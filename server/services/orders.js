// Système central de commandes (cahier d'ordonnance du 28/11/2026, §17) : toutes les ventes du catalogue passent par ici.
// Cycle : produit → Monetization Manager → prix serveur → conditions acceptées → commande (photographie) → paiement existant
// → confirmation du fournisseur → commande payée → service activé (si le module a branché son activateur) → facture → notification.
// Le prix et les conditions sont COPIÉS du catalogue : jamais lus depuis le navigateur, jamais modifiés ensuite par un changement du produit.
// Les parcours historiques (mise à la une, Premium) restent dans payments.js, inchangés.
import { newId } from "../lib/security.js";
import { badRequest, conflict, forbidden, notFound } from "../lib/errors.js";
import { MAX_CREDITS_PER_ORDER, MAX_DURATION_DAYS } from "../lib/publication-credits.js";
import { ORDER_LABELS, ORDER_STATUSES, canTransition, lineAmount } from "../lib/orders.js";
import { AGENCY_DURATIONS_MONTHS, agencySubscriptionPrice } from "../lib/agency-subscriptions.js";

const iso = (d) => (d instanceof Date ? d.toISOString() : d ?? null);
const str = (v, max) => String(v ?? "").trim().slice(0, max);
const num = (v) => Number(v);
const PAGE = 50;

const itemView = (i) => ({
  id: i.id, productCode: i.product_code, name: i.name, module: i.module_code, pricingMode: i.pricing_mode, unitAmount: num(i.unit_amount),
  rateBp: i.rate_bp, durationDays: i.duration_days, quantity: i.quantity, currency: i.currency, lineAmount: num(i.line_amount), amount: num(i.line_amount),
  conditions: i.conditions, termsVersion: i.terms_version, listingsIncluded: i.listings_included ?? null, durationMonths: i.duration_months ?? null,
});

export const orderView = (o, items = []) => ({
  id: o.id, reference: o.reference, userId: o.user_id, module: o.module_code, status: o.status, statusLabel: ORDER_LABELS[o.status] ?? o.status,
  country: o.country_code, currency: o.currency, total: num(o.total_amount), termsVersion: o.terms_version,
  target: o.target_type ? { type: o.target_type, id: o.target_id } : null, paymentId: o.payment_id ?? null,
  createdAt: iso(o.created_at), statusChangedAt: iso(o.status_changed_at), paidAt: iso(o.paid_at), activatedAt: iso(o.activated_at), expiresAt: iso(o.expires_at),
  cancelledAt: iso(o.cancelled_at), refundedAt: iso(o.refunded_at), refundReason: o.refund_reason ?? null,
  items: items.map(itemView),
});

export function createOrders({ db, accounts = null, monetization, payments = null, notify = null, referrals = null, revenueSplit = null }) {
  /**
   * Activateurs par module (Phase 3 et suivantes) : { validate?(q, userId, target, product), activate(tx, order, items) → { expiresAt? }, deactivate?(tx, order, items) }.
   * `validate` est rejoué à la création ET au paiement (l'annonce visée a pu changer entre-temps).
   */
  const activators = new Map();
  const active = (userId) => accounts?.requireActive(userId);
  const nameOf = (items) => items.map((i) => i.name ?? i.product_code).join(", ");

  /**
   * Transition contrôlée : verrouille, vérifie le tableau des transitions, écrit l'historique (horodatage réel, pour l'ordre).
   * `idempotent` : un statut déjà atteint est renvoyé tel quel (webhooks rejoués) ; sinon il est refusé comme toute transition absente.
   */
  async function move(q, orderId, to, actorId, note = "", extra = {}, { idempotent = true } = {}) {
    const [o] = await q.query("select * from ika_commercial_orders where id = $1 for update", [orderId]);
    if (!o) throw notFound("Commande introuvable.");
    if (idempotent && o.status === to && to !== "PAYMENT_INITIATED") return o;
    if (!canTransition(o.status, to)) throw conflict(`Transition refusée : ${ORDER_LABELS[o.status] ?? o.status} → ${ORDER_LABELS[to] ?? to}.`);
    const sets = ["status = $2", "updated_at = now()", "status_changed_at = now()", "previous_status = $3"];
    const params = [orderId, to, o.status];
    const stamp = { PAID: "paid_at", ACTIVATED: "activated_at", CANCELLED: "cancelled_at", REFUNDED: "refunded_at" }[to];
    if (stamp) sets.push(`${stamp} = coalesce(${stamp}, now())`);
    for (const [col, val] of Object.entries(extra)) { params.push(val); sets.push(`${col} = $${params.length}`); }
    const [row] = await q.query(`update ika_commercial_orders set ${sets.join(", ")} where id = $1 returning *`, params);
    await event(q, orderId, o.status, to, actorId, note);
    return row;
  }
  // actor_id : utilisateur ou membre de l'équipe ; null pour le fournisseur de paiement et le système (précisé dans la note).
  const event = (q, orderId, from, to, actorId, note) => q.query(
    "insert into ika_order_events (id, order_id, from_status, to_status, actor_id, note, created_at) values ($1, $2, $3, $4, $5, $6, clock_timestamp())",
    [newId("oev"), orderId, from, to, actorId, str(note, 500)]);

  const itemsOf = (q, orderId) => q.query("select * from ika_order_items where order_id = $1 order by id", [orderId]);

  async function activateIfPossible(q, order) {
    const activator = activators.get(order.module_code);
    if (!activator) return order; // aucun service branché pour ce module : la commande reste « paiement confirmé »
    const out = (await activator.activate(q, order, await itemsOf(q, order.id))) ?? {};
    return move(q, order.id, "ACTIVATED", null, "Système : service activé", out.expiresAt ? { expires_at: out.expiresAt } : {});
  }

  async function ownOrder(userId, orderId) {
    const [o] = await db.query("select * from ika_commercial_orders where id = $1 and user_id = $2", [str(orderId, 80), userId]);
    if (!o) throw notFound("Commande introuvable."); // une commande d'autrui est « introuvable »
    return o;
  }

  // Effets des paiements de commandes, appelés par payments.js dans SA transaction.
  payments?.setOrderHooks({
    async onPaid(tx, payment) {
      const [o] = await tx.query("select * from ika_commercial_orders where id = $1 for update", [payment.order_id]);
      if (!o) throw notFound("Commande du paiement introuvable.");
      if (num(o.total_amount) !== num(payment.amount_xof) || o.currency !== (payment.currency ?? "XOF")) throw conflict("Montant ou devise différents de la commande.");
      const paid = ["PAID", "ACTIVATED", "EXPIRED", "REFUND_REQUESTED", "REFUNDED"].includes(o.status) ? o
        : await move(tx, o.id, "PAID", null, `Fournisseur : paiement ${payment.id} confirmé`, { payment_id: payment.id });
      if (paid.status === "PAID") await activateIfPossible(tx, paid);
      const items = await itemsOf(tx, o.id);
      // Répartition des revenus (TASK-011) : sans effet tant que l'interrupteur « revenue_split » est coupé ou qu'aucune règle n'est active.
      await revenueSplit?.onPaid(tx, payment, o, items);
      return `${o.reference} — ${nameOf(items)}`;
    },
    async onRefunded(tx, payment, { by, reason }) {
      // Reprise au prorata des parts déjà réparties (sans effet si ce paiement n'a pas été réparti).
      await revenueSplit?.onRefunded(tx, payment);
      const [o] = await tx.query("select * from ika_commercial_orders where id = $1 for update", [payment.order_id]);
      if (!o || !["PAID", "ACTIVATED", "EXPIRED", "REFUND_REQUESTED"].includes(o.status)) return;
      const activator = activators.get(o.module_code);
      if (activator?.deactivate && o.activated_at) await activator.deactivate(tx, o, await itemsOf(tx, o.id));
      // by = « provider » quand le fournisseur confirme lui-même : ce n'est pas un compte (actor_id est une clé vers les utilisateurs).
      const actor = by && by !== "provider" ? by : null;
      await move(tx, o.id, "REFUNDED", actor, by === "provider" ? str(`Fournisseur : ${reason}`, 300) : str(reason, 300), { refund_reason: str(reason, 300) });
      await referrals?.onOrderRefunded(tx, o.id);
      return { userId: o.user_id, orderReference: o.reference, reason: str(reason, 300) };
    },
    async onFailed(tx, payment, note) {
      const [o] = await tx.query("select * from ika_commercial_orders where id = $1 for update", [payment.order_id]);
      if (!o || !canTransition(o.status, "FAILED")) return;
      await move(tx, payment.order_id, "FAILED", null, `Fournisseur : ${note}`);
      return { userId: o.user_id, orderReference: o.reference, note: str(note, 300) };
    },
    async afterPaid(payment) {
      await referrals?.onOrderPaid(payment.order_id);
      if (!notify) return;
      const [o] = await db.query("select reference, status from ika_commercial_orders where id = $1", [payment.order_id]);
      if (o) await notify(payment.user_id, { kind: "ORDER", title: `Paiement confirmé — commande ${o.reference}`, body: o.status === "ACTIVATED" ? "Votre service est activé." : "Votre paiement est confirmé. Le service sera activé par l'équipe.", link: "#/paiements" });
    },
    async afterRefund(payment, refund) {
      if (!notify || !refund?.userId) return;
      await notify(refund.userId, {
        kind: "ORDER_REFUNDED",
        title: `Remboursement confirmé — commande ${refund.orderReference}`,
        body: refund.reason
          ? `Le remboursement de votre commande est confirmé. Le service associé a été retiré. Motif : ${refund.reason}`
          : "Le remboursement de votre commande est confirmé. Le service associé a été retiré.",
        link: "#/paiements",
      });
    },
    async afterFailed(payment, failure) {
      if (!notify || !failure?.userId) return;
      await notify(failure.userId, {
        kind: "ORDER_PAYMENT_FAILED",
        title: `Paiement non abouti — commande ${failure.orderReference}`,
        body: failure.note
          ? `Le paiement de votre commande n'a pas abouti. Vous pouvez réessayer. Motif : ${failure.note}`
          : "Le paiement de votre commande n'a pas abouti. Vous pouvez réessayer depuis vos commandes.",
        link: "#/paiements",
      });
    },
  });

  /**
   * Création d'une commande. Le navigateur n'envoie que le code produit, le pays, la quantité et la version des conditions acceptée :
   * prix, devise et conditions sont lus en base et figés dans la commande.
   */
  async function createOrder(userId, { productCode, country = null, quantity = 1, durationMonths = null, termsVersion = null, target = null } = {}) {
    await active(userId);
    if (typeof productCode !== "string" || !productCode.trim()) throw badRequest("Produit obligatoire.");
    const code = str(productCode, 40).toUpperCase();
    const qty = Number(quantity ?? 1);
    if (!Number.isInteger(qty) || qty < 1 || qty > 1000) throw badRequest("Quantité invalide.");
    const agencyPlan = /^AGENCY_(STANDARD|PROFESSIONNELLE|ENTREPRISE)$/.test(code);
    const months = durationMonths == null ? null : Number(durationMonths);
    if (agencyPlan && (!AGENCY_DURATIONS_MONTHS.includes(months) || qty !== 1)) throw badRequest("Choisissez une durée agence de 1, 3, 6 ou 12 mois (une formule par commande).");
    if (!agencyPlan && durationMonths != null) throw badRequest("Durée en mois réservée aux formules agence.");
    const [p0] = await db.query("select module_code, country_code from ika_commercial_products where code = $1", [code]);
    if (!p0) throw notFound("Produit commercial introuvable.");
    const cc = country ? str(country, 2).toUpperCase() : p0.country_code;
    const decision = await monetization.check(userId, { module: p0.module_code, productCode: code, country: cc, termsVersion: termsVersion === null ? null : Number(termsVersion) });
    if (!decision.allowed) throw forbidden(decision.message);
    const p = decision.product;
    if (p.pricingMode === "PERCENT") throw badRequest("Ce produit est une commission : il ne se commande pas directement.");
    const amount = agencyPlan ? agencySubscriptionPrice(p.amount, months) : lineAmount({ pricingMode: p.pricingMode, unitAmount: p.amount, quantity: qty });
    if (amount > 0 && (!payments || (payments.orderPaymentsOpen && !(await payments.orderPaymentsOpen())))) {
      throw forbidden("Les achats payants du catalogue ne sont pas ouverts actuellement.");
    }
    if (amount > 0 && (!payments?.canPayOrder || !(await payments.canPayOrder(p.currency, amount)))) {
      throw badRequest("Cette commande ne peut pas être encaissée par le fournisseur actuel : devise XOF requise, montant strictement positif et plafond de 5 000 000 FCFA.");
    }
    // Annonces incluses : seulement pour les formules de publication et d'abonnement ; photographie du produit au moment de la commande.
    const included = (p.module === "PUBLICATION" || p.module === "SUBSCRIPTIONS") && p.quantity ? Number(p.quantity) : null;
    // Contrôlé AVANT le paiement : une commande que l'activation refuserait ne doit jamais pouvoir être encaissée.
    if ((p.module === "PUBLICATION" || included) && (included ?? 1) * qty > MAX_CREDITS_PER_ORDER) throw badRequest(`Une commande donne au plus ${MAX_CREDITS_PER_ORDER} annonces : réduisez la quantité.`);
    if (p.module === "SUBSCRIPTIONS" && included && Number(p.durationDays) * qty > MAX_DURATION_DAYS) throw badRequest(`Un abonnement avec annonces incluses couvre au plus ${MAX_DURATION_DAYS} jours par commande : réduisez la quantité.`);
    const targetType = target?.type ? str(target.type, 30) : null;
    if (targetType && !/^[a-z_]{2,30}$/.test(targetType)) throw badRequest("Cible invalide.");
    const targetId = targetType ? str(target.id, 80) : null;
    await activators.get(p.module)?.validate?.(db, userId, targetType ? { type: targetType, id: targetId } : null, p);
    return db.transaction(async (tx) => {
      // Double clic ou double envoi : une commande identique encore en attente depuis moins de 30 minutes est reprise.
      await tx.query("select pg_advisory_xact_lock(hashtext($1))", [`order:${userId}:${code}`]);
      const [open] = await tx.query(
        `select o.* from ika_commercial_orders o join ika_order_items i on i.order_id = o.id
          where o.user_id = $1 and i.product_code = $2 and i.quantity = $3 and i.duration_months is not distinct from $5 and o.status in ('PENDING', 'PAYMENT_INITIATED')
            and o.target_id is not distinct from $4 and o.created_at > now() - interval '30 minutes' limit 1`, [userId, code, qty, targetId, months]);
      if (open) return { ...orderView(open, await itemsOf(tx, open.id)), reused: true };
      const id = newId("ord");
      const [{ ref }] = await tx.query("select 'CMD-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('ika_order_seq')::text, 6, '0') as ref");
      await tx.query(
        `insert into ika_commercial_orders (id, reference, user_id, module_code, status, country_code, currency, total_amount, terms_version, terms_accepted_at, target_type, target_id)
         values ($1, $2, $3, $4, 'PENDING', $5, $6, $7, $8, case when $8 > 0 then now() end, $9, $10)`,
        [id, ref, userId, p.module, p.country, p.currency, amount, p.termsVersion ?? 0, targetType, targetId]);
      await tx.query(
        `insert into ika_order_items (id, order_id, product_id, product_code, name, module_code, pricing_mode, unit_amount, rate_bp, duration_days,
           quantity, currency, line_amount, conditions, terms_version, listings_included, duration_months) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)`,
        [newId("oit"), id, p.id, p.code, p.name, p.module, p.pricingMode, p.amount, p.rateBp ?? null, p.durationDays ?? null, qty, p.currency, amount, p.conditions ?? "", p.termsVersion ?? 0, included, months]);
      await event(tx, id, null, "PENDING", userId, "Commande créée");
      // Produit gratuit : aucune demande de paiement ; la commande est directement confirmée (puis activée si possible).
      let [final] = await tx.query("select * from ika_commercial_orders where id = $1", [id]);
      if (amount === 0) { final = await move(tx, id, "PAID", null, "Système : produit gratuit, aucun paiement"); final = await activateIfPossible(tx, final); }
      return orderView(final, await itemsOf(tx, id));
    });
  }

  /** Changement de statut demandé explicitement (équipe, tâches) : strict, atomique — deux appels simultanés ne passent pas tous les deux. */
  async function transition(orderId, to, actorId = null, note = "") {
    if (!ORDER_STATUSES.includes(to)) throw badRequest("Statut inconnu.");
    return db.transaction(async (tx) => {
      const row = await move(tx, str(orderId, 80), to, actorId, note, {}, { idempotent: false });
      return orderView(row, await itemsOf(tx, row.id));
    });
  }

  async function mine(userId, { page = 1 } = {}) {
    const offset = (Math.max(1, Math.floor(Number(page) || 1)) - 1) * PAGE;
    const rows = await db.query("select * from ika_commercial_orders where user_id = $1 order by created_at desc limit $2 offset $3", [userId, PAGE, offset]);
    const items = rows.length ? await db.query("select * from ika_order_items where order_id = any($1::text[]) order by id", [rows.map((r) => r.id)]) : [];
    return rows.map((o) => orderView(o, items.filter((i) => i.order_id === o.id)));
  }

  return {
    activators,
    paymentOpen: async () => Boolean(payments?.orderPaymentsOpen && await payments.orderPaymentsOpen()),
    registerActivator(module, activator) { activators.set(module, activator); },
    createOrder,
    create: createOrder,
    transition,
    mine,
    listMine: (userId) => mine(userId),
    async get(orderId, userId) {
      const o = await ownOrder(userId, orderId);
      return orderView(o, await itemsOf(db, o.id));
    },

    /** Paiement : nouveau contrôle du Monetization Manager (la configuration a pu changer depuis la commande). */
    async pay(userId, orderId) {
      await active(userId);
      if (!payments) throw conflict("Paiement en ligne indisponible.");
      const o0 = await ownOrder(userId, orderId);
      const [item] = await db.query("select product_code from ika_order_items where order_id = $1 order by id limit 1", [o0.id]);
      const d = await monetization.check(userId, { module: o0.module_code, productCode: item.product_code, country: o0.country_code, termsVersion: o0.terms_version });
      if (!d.allowed) throw forbidden(d.message);
      await activators.get(o0.module_code)?.validate?.(db, userId, o0.target_type ? { type: o0.target_type, id: o0.target_id } : null, d.product);
      const { reserved, order } = await db.transaction(async (tx) => {
        const [o] = await tx.query("select * from ika_commercial_orders where id = $1 for update", [o0.id]);
        if (!["PENDING", "PAYMENT_INITIATED", "FAILED"].includes(o.status)) throw conflict(`Commande ${ORDER_LABELS[o.status] ?? o.status} : paiement impossible.`);
        const r = await payments.reserveOrderPayment(tx, o);
        if (!r.open) await move(tx, o.id, "PAYMENT_INITIATED", userId, "Demande de paiement créée", { payment_id: r.id });
        return { reserved: r, order: o };
      });
      return payments.startOrderPayment(userId, reserved, `${order.reference} — ${nameOf(await itemsOf(db, order.id))}`);
    },

    /** Services arrivés à échéance : « Service activé » → « Service expiré » (l'effet lui-même s'arrête à sa date). Rejouable. */
    async expireDue() {
      const due = await db.query("select id from ika_commercial_orders where status = 'ACTIVATED' and expires_at is not null and expires_at <= now() order by expires_at limit 500");
      let n = 0;
      for (const { id } of due) {
        await db.transaction(async (tx) => {
          const [o] = await tx.query("select status, expires_at from ika_commercial_orders where id = $1 for update", [id]);
          if (o?.status === "ACTIVATED" && o.expires_at && new Date(o.expires_at) <= new Date()) { await move(tx, id, "EXPIRED", null, "Système : échéance atteinte"); n += 1; }
        });
      }
      return n;
    },

    /** Produits actifs d'un module proposés à CET utilisateur (décision du Monetization Manager, produit par produit). */
    async available(userId, { module, country = null } = {}) {
      const mod = str(module, 40).toUpperCase();
      const rows = await db.query("select code, country_code, terms_version from ika_commercial_products where module_code = $1 and active and ($2::text is null or country_code = $2) order by amount, code", [mod, country ? str(country, 2).toUpperCase() : null]);
      const out = [];
      for (const r of rows) {
        // Version en vigueur supposée acceptée pour l'affichage seulement : l'acceptation réelle est exigée à la commande.
        const d = await monetization.check(userId, { module: mod, productCode: r.code, country: r.country_code, termsVersion: r.terms_version });
        if (d.allowed) {
          const p = d.product;
          if (p.pricingMode === "PERCENT") continue; // Une commission est un calcul interne, jamais une offre achetable.
          if (Number(p.amount) > 0 && (!payments?.canPayOrder || !(await payments.canPayOrder(p.currency, p.amount)))) continue;
          out.push({ code: p.code, name: p.name, description: p.description ?? "", module: p.module, country: p.country, currency: p.currency, amount: p.amount, pricingMode: p.pricingMode, durationDays: p.durationDays, durationMonthsOptions: /^AGENCY_(STANDARD|PROFESSIONNELLE|ENTREPRISE)$/.test(p.code) ? [...AGENCY_DURATIONS_MONTHS] : [], campaignSponsorship: /^SPONSOR_CAMPAIGN_/.test(p.code), quantity: p.quantity ?? null, conditions: p.conditions ?? "", termsVersion: p.termsVersion ?? 0 });
        }
      }
      return out;
    },

    async cancel(userId, orderId) {
      const o = await ownOrder(userId, orderId);
      if (!["PENDING", "FAILED"].includes(o.status)) throw conflict("Seule une commande en attente ou en échec peut être annulée.");
      return db.transaction(async (tx) => orderView(await move(tx, o.id, "CANCELLED", userId, "Annulée par le client"), await itemsOf(tx, o.id)));
    },

    async requestRefund(userId, orderId, reason) {
      const why = str(reason, 300);
      if (why.length < 5) throw badRequest("Indiquez le motif de la demande de remboursement.");
      const result = await db.transaction(async (tx) => {
        const [o] = await tx.query("select * from ika_commercial_orders where id = $1 and user_id = $2 for update", [str(orderId, 80), userId]);
        if (!o) throw notFound("Commande introuvable.");
        const updated = await move(tx, o.id, "REFUND_REQUESTED", userId, why, { refund_reason: why });
        return { order: orderView(updated, await itemsOf(tx, o.id)), reference: o.reference };
      });
      if (notify) {
        await notify(userId, {
          kind: "ORDER_REFUND_REQUESTED",
          title: `Demande de remboursement reçue — commande ${result.reference}`,
          body: "Votre demande a été transmise à l'équipe pour examen.",
          link: "#/paiements",
        }).catch(() => undefined);
        const staff = await db.query(
          "select user_id from ika_profiles where staff_role = 'SUPERADMIN' and account_status = 'ACTIVE'",
        );
        await Promise.all(staff.map((row) => notify(row.user_id, {
          kind: "ORDER_REFUND_REVIEW",
          title: `Demande de remboursement à examiner — ${result.reference}`,
          body: "Un client a demandé le remboursement d'une commande.",
          link: "/owner#/orders",
        }).catch(() => undefined)));
      }
      return result.order;
    },

    /** Owner Center : commandes paginées, filtrables par statut ; détail avec historique. */
    async adminList(actorId, { status = null, page = 1 } = {}) {
      await accounts.requirePermission(actorId, "economie.paiements");
      const st = status && ORDER_STATUSES.includes(status) ? status : null;
      const offset = (Math.max(1, Math.floor(Number(page) || 1)) - 1) * PAGE;
      const rows = await db.query(
        `select o.*, u.name as customer from ika_commercial_orders o join ika_users u on u.id = o.user_id
          where ($1::text is null or o.status = $1) order by o.created_at desc limit $2 offset $3`, [st, PAGE + 1, offset]);
      const counts = await db.query("select status, count(*)::int as n, currency, coalesce(sum(total_amount), 0)::bigint as total from ika_commercial_orders group by status, currency");
      const list = rows.slice(0, PAGE);
      const items = list.length ? await db.query("select * from ika_order_items where order_id = any($1::text[]) order by id", [list.map((r) => r.id)]) : [];
      return {
        orders: list.map((o) => ({ ...orderView(o, items.filter((i) => i.order_id === o.id)), customer: o.customer })),
        hasMore: rows.length > PAGE,
        // Totaux par statut ET par devise : jamais d'addition de devises différentes.
        totals: counts.map((c) => ({ status: c.status, label: ORDER_LABELS[c.status], currency: c.currency, count: c.n, total: num(c.total) })),
      };
    },
    async adminDetail(actorId, orderId) {
      await accounts.requirePermission(actorId, "economie.paiements");
      const [o] = await db.query("select o.*, u.name as customer from ika_commercial_orders o join ika_users u on u.id = o.user_id where o.id = $1", [str(orderId, 80)]);
      if (!o) throw notFound("Commande introuvable.");
      const [items, events, paymentsRows] = await Promise.all([
        itemsOf(db, o.id),
        db.query(`select e.from_status, e.to_status, coalesce(u.name, 'Système / fournisseur') as actor, e.note, e.created_at
                    from ika_order_events e left join ika_users u on u.id = e.actor_id where e.order_id = $1 order by e.created_at, e.id`, [o.id]),
        db.query("select id, status, amount_xof, currency, provider, created_at, paid_at, refunded_at from ika_payments where order_id = $1 order by created_at", [o.id]),
      ]);
      const view = orderView(o, items);
      return {
        ...view, customer: o.customer,
        snapshots: view.items,
        history: events.map((e) => ({ from: e.from_status, to: e.to_status, actor: e.actor, note: e.note, at: iso(e.created_at) })),
        payments: paymentsRows.map((p) => ({ id: p.id, status: p.status, amount: p.amount_xof, currency: p.currency, provider: p.provider, createdAt: iso(p.created_at), paidAt: iso(p.paid_at), refundedAt: iso(p.refunded_at) })),
      };
    },
    /** Demande de remboursement refusée par l'équipe : la commande revient à son état précédent (payée ou activée). */
    async rejectRefund(actorId, orderId, note) {
      await accounts.requirePermission(actorId, "economie.remboursements");
      const result = await db.transaction(async (tx) => {
        const [o] = await tx.query("select * from ika_commercial_orders where id = $1 for update", [str(orderId, 80)]);
        if (!o) throw notFound("Commande introuvable.");
        if (o.status !== "REFUND_REQUESTED") throw conflict("Aucune demande de remboursement en cours.");
        const back = o.activated_at ? "ACTIVATED" : "PAID";
        const reason = str(note, 300) || "Demande de remboursement refusée";
        return {
          order: orderView(await move(tx, o.id, back, actorId, reason), await itemsOf(tx, o.id)),
          userId: o.user_id,
          reference: o.reference,
          reason,
        };
      });
      if (notify) await notify(result.userId, {
        kind: "ORDER_REFUND_REJECTED",
        title: `Demande de remboursement refusée — commande ${result.reference}`,
        body: `Votre demande de remboursement a été refusée. Motif : ${result.reason}`,
        link: "#/paiements",
      }).catch(() => undefined);
      return result.order;
    },
  };
}
