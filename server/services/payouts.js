// Retraits des apporteurs, lot 5 étape 1 (TASK-014, cahier d'ordonnance §20.1 ; migration 109) : DEMANDE et CONTRÔLE DU SOLDE seulement.
// Aucun versement et aucune écriture au journal financier ici : validation, exécution et écriture PAYOUT viendront à l'étape 2.
// Décisions du propriétaire (01/12/2026) : apporteurs seuls ; Orange Money, Wave, Moov Money sur un numéro au nom de l'apporteur, vérifié par
// l'équipe avant le premier retrait ; changement de numéro = retour en vérification ; seuils par devise réglables par le Superadmin.
// Fermé par défaut : sans le réglage « payouts » à { enabled: true }, aucun moyen de paiement ni aucune demande ne s'enregistre.
// Une annulation par l'apporteur reste possible interrupteur coupé (elle libère le solde, elle n'engage rien).
// Solde : disponible du journal (PARTNER_COMMISSION + PAYOUT du bénéficiaire, par devise, essai et réel séparés) moins les demandes ouvertes.
// Le calcul et l'enregistrement se font dans une transaction qui verrouille l'apporteur : deux demandes simultanées ne dépassent pas le solde.
import { newId } from "../lib/security.js";
import { badRequest, conflict, forbidden, notFound } from "../lib/errors.js";
import { normalizePhone } from "../lib/rules.js";
import {
  SWITCH_KEY, LIMITS_KEY, OPERATORS, OPEN_STATUSES, STATUSES, CURRENCY,
  switchOpen, validLimit, normalizeLimits, checkRequest, checkMethod, methodChanged,
} from "../lib/payout-rules.js";

const HISTORY_MAX = 50;
const LIST_MAX = 200;
const DUPLICATE_SECONDS = 60;
const MAX_SAFE = BigInt(Number.MAX_SAFE_INTEGER);
const iso = (d) => (d instanceof Date ? d.toISOString() : d ?? null);
const str = (v, n) => String(v ?? "").trim().slice(0, n);

function safe(value) {
  let big;
  try { big = BigInt(value); } catch { throw conflict("Montant illisible."); }
  if (big > MAX_SAFE || big < -MAX_SAFE) throw conflict("Montant trop grand pour être traité sans risque d'erreur.");
  return Number(big);
}

const methodView = (m) => m && ({
  id: m.id, operator: m.operator, operatorLabel: OPERATORS[m.operator] ?? m.operator, phone: m.phone, holderName: m.holder_name,
  status: m.status, verifiedAt: iso(m.verified_at), updatedAt: iso(m.updated_at),
});
const requestView = (r) => ({
  id: r.id, reference: r.reference, amount: safe(r.amount), currency: r.currency, test: r.test, status: r.status,
  operator: r.operator, operatorLabel: OPERATORS[r.operator] ?? r.operator, phone: r.phone, holderName: r.holder_name,
  createdAt: iso(r.created_at), closedAt: iso(r.closed_at),
});

export function createPayouts({ db, accounts }) {
  async function setting(q, key) {
    const [row] = await q.query("select value from ika_superadmin_settings where key = $1", [key]);
    return row?.value ?? null;
  }
  const isOpen = async (q = db) => switchOpen(await setting(q, SWITCH_KEY));
  const limitsOf = async (q = db) => normalizeLimits(await setting(q, LIMITS_KEY));

  /** Soldes d'un apporteur, par devise et par nature (essai/réel) : disponible du journal, réservé par les demandes ouvertes. */
  async function pools(q, partnerId) {
    const [journal, open] = await Promise.all([
      q.query(
        `select currency::text as currency, (coalesce(provider, '') = 'fake') as test, coalesce(sum(amount), 0)::text as available
           from ika_financial_entries where beneficiary = $1 and entry_type in ('PARTNER_COMMISSION', 'PAYOUT') group by 1, 2`, [partnerId]),
      q.query(
        `select currency::text as currency, test, coalesce(sum(amount), 0)::text as reserved
           from ika_payout_requests where partner_id = $1 and status = any($2::text[]) group by 1, 2`, [partnerId, OPEN_STATUSES]),
    ]);
    const map = new Map();
    const key = (c, t) => `${c}:${t}`;
    for (const r of journal) map.set(key(r.currency, r.test), { currency: r.currency, test: r.test, available: safe(r.available), reserved: 0 });
    for (const r of open) {
      const line = map.get(key(r.currency, r.test)) ?? { currency: r.currency, test: r.test, available: 0, reserved: 0 };
      line.reserved = safe(r.reserved);
      map.set(key(r.currency, r.test), line);
    }
    return [...map.values()].map((p) => ({ ...p, claimable: Math.max(0, p.available - p.reserved) }))
      .sort((a, b) => a.currency.localeCompare(b.currency) || Number(a.test) - Number(b.test));
  }

  async function partnerOf(q, userId, { lock = false } = {}) {
    const [p] = await q.query(`select id, full_name, status from ika_referral_partners where user_id = $1${lock ? " for update" : ""}`, [userId]);
    if (!p) throw notFound("Retraits réservés aux apporteurs d'affaires inscrits.");
    return p;
  }
  const requireActivePartner = (p) => { if (p.status !== "ACTIVE") throw forbidden("Votre inscription d'apporteur n'est pas active : retrait impossible."); };
  const event = (q, e) => q.query(
    `insert into ika_payout_events (partner_id, request_id, kind, from_status, to_status, actor_id, note, data) values ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [e.partnerId, e.requestId ?? null, e.kind, e.from ?? null, e.to ?? null, e.actorId, str(e.note, 500), JSON.stringify(e.data ?? {})]);

  return {
    SWITCH_KEY, LIMITS_KEY,
    enabled: () => isOpen(db),

    /** Vue de l'apporteur connecté : interrupteur, seuils, moyen de paiement, soldes réclamables, 50 dernières demandes. */
    async mine(userId) {
      await accounts.requireActive(userId);
      const p = await partnerOf(db, userId);
      const [enabled, limits, [method], balances, rows] = await Promise.all([
        isOpen(), limitsOf(), db.query("select * from ika_payout_methods where partner_id = $1", [p.id]), pools(db, p.id),
        db.query("select * from ika_payout_requests where partner_id = $1 order by created_at desc, id desc limit $2", [p.id, HISTORY_MAX + 1]),
      ]);
      return {
        enabled, limits, operators: Object.entries(OPERATORS).map(([code, label]) => ({ code, label })),
        partner: { id: p.id, name: p.full_name, status: p.status }, method: methodView(method) ?? null, balances,
        requests: rows.slice(0, HISTORY_MAX).map(requestView), requestsTruncated: rows.length > HISTORY_MAX,
      };
    },

    /** Enregistre ou change le moyen de paiement. Tout changement le remet en vérification ; refusé s'il reste une demande ouverte. */
    async setMethod(userId, body = {}) {
      await accounts.requireActive(userId);
      if (!(await isOpen())) throw forbidden("Les retraits ne sont pas ouverts.");
      const check = checkMethod(body);
      if (!check.ok) throw badRequest(check.reason);
      const phone = normalizePhone(String(body.phone ?? ""));
      if (!phone) throw badRequest("Numéro de téléphone invalide.");
      const next = { operator: String(body.operator), phone, holderName: str(body.holderName, 120) };
      return db.transaction(async (tx) => {
        const p = await partnerOf(tx, userId, { lock: true });
        requireActivePartner(p);
        const [before] = await tx.query("select * from ika_payout_methods where partner_id = $1", [p.id]);
        if (!methodChanged(before, next)) return { method: methodView(before), changed: false };
        const [open] = await tx.query("select count(*)::int as n from ika_payout_requests where partner_id = $1 and status = any($2::text[])", [p.id, OPEN_STATUSES]);
        if (before && open.n > 0) throw conflict("Annulez d'abord vos demandes de retrait en cours avant de changer de moyen de paiement.");
        const [row] = before
          ? await tx.query(
            `update ika_payout_methods set operator = $2, phone = $3, holder_name = $4, status = 'PENDING', verified_by = null, verified_at = null,
                    verification_note = '', updated_at = now() where id = $1 returning *`, [before.id, next.operator, next.phone, next.holderName])
          : await tx.query(
            "insert into ika_payout_methods (id, partner_id, operator, phone, holder_name) values ($1,$2,$3,$4,$5) returning *",
            [newId("pm"), p.id, next.operator, next.phone, next.holderName]);
        await event(tx, {
          partnerId: p.id, kind: before ? "METHOD_CHANGED" : "METHOD_SET", from: before?.status ?? null, to: "PENDING", actorId: userId,
          data: { operator: next.operator, before: before ? { operator: before.operator, status: before.status } : null },
        });
        return { method: methodView(row), changed: true };
      });
    },

    /** Crée une demande de retrait après contrôle du solde et des seuils. Aucun versement, aucune écriture au journal. */
    async request(userId, body = {}) {
      await accounts.requireActive(userId);
      if (!(await isOpen())) throw forbidden("Les retraits ne sont pas ouverts.");
      const amount = typeof body.amount === "number" ? body.amount : Number.NaN;
      const currency = String(body.currency ?? "").trim().toUpperCase();
      if (!CURRENCY.test(currency)) throw badRequest("Devise invalide.");
      if (body.test !== undefined && typeof body.test !== "boolean") throw badRequest("Solde d'essai : vrai ou faux attendu.");
      const test = body.test === true;
      return db.transaction(async (tx) => {
        const p = await partnerOf(tx, userId, { lock: true }); // sérialise les demandes d'un même apporteur
        requireActivePartner(p);
        if (!(await isOpen(tx))) throw forbidden("Les retraits ne sont pas ouverts.");
        const [method] = await tx.query("select * from ika_payout_methods where partner_id = $1", [p.id]);
        if (!method) throw badRequest("Enregistrez d'abord votre moyen de paiement (Orange Money, Wave ou Moov Money).");
        if (method.status === "REJECTED") throw conflict("Votre moyen de paiement a été refusé par l'équipe : enregistrez-en un autre.");
        const pool = (await pools(tx, p.id)).find((x) => x.currency === currency && x.test === test) ?? { available: 0, reserved: 0 };
        const check = checkRequest({ amount, currency, limits: await limitsOf(tx), available: pool.available, reserved: pool.reserved });
        if (!check.ok) throw (check.reason.startsWith("Solde") ? conflict : badRequest)(check.reason);
        const [dup] = await tx.query(
          `select id from ika_payout_requests where partner_id = $1 and amount = $2 and currency = $3 and test = $4 and status = 'REQUESTED'
              and created_at > now() - make_interval(secs => $5)`, [p.id, amount, currency, test, DUPLICATE_SECONDS]);
        if (dup) throw conflict("Une demande identique vient d'être enregistrée.");
        const [row] = await tx.query(
          `insert into ika_payout_requests (id, partner_id, user_id, amount, currency, test, method_id, operator, phone, holder_name)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning *`,
          [newId("prq"), p.id, userId, amount, currency, test, method.id, method.operator, method.phone, method.holder_name]);
        await event(tx, { partnerId: p.id, requestId: row.id, kind: "REQUESTED", to: "REQUESTED", actorId: userId,
          data: { amount, currency, test, methodStatus: method.status } });
        return requestView(row);
      });
    },

    /** L'apporteur annule sa propre demande, tant qu'elle n'est pas validée. Possible même interrupteur coupé. */
    async cancel(userId, requestId, { note = "" } = {}) {
      await accounts.requireActive(userId);
      return db.transaction(async (tx) => {
        const p = await partnerOf(tx, userId, { lock: true });
        const [r] = await tx.query("select * from ika_payout_requests where id = $1 and partner_id = $2 for update", [str(requestId, 80), p.id]);
        if (!r) throw notFound("Demande de retrait introuvable.");
        if (r.status !== "REQUESTED") throw conflict("Seule une demande en attente peut être annulée.");
        const [row] = await tx.query(
          "update ika_payout_requests set status = 'CANCELLED', closed_at = now(), updated_at = now() where id = $1 returning *", [r.id]);
        await event(tx, { partnerId: p.id, requestId: r.id, kind: "CANCELLED", from: "REQUESTED", to: "CANCELLED", actorId: userId, note });
        return requestView(row);
      });
    },

    /** Demandes de tous les apporteurs, pour l'équipe (permission « economie.retraits »), 200 au plus, filtre de statut facultatif. */
    async listForStaff(actorId, { status = "" } = {}) {
      await accounts.requirePermission(actorId, "economie.retraits");
      const s = str(status, 20).toUpperCase();
      if (s && !STATUSES.includes(s)) throw badRequest("Statut inconnu.");
      const rows = await db.query(
        `select r.*, p.full_name, m.status as method_status from ika_payout_requests r
           left join ika_referral_partners p on p.id = r.partner_id left join ika_payout_methods m on m.id = r.method_id
          where ($1 = '' or r.status = $1) order by r.created_at desc, r.id desc limit $2`, [s, LIST_MAX]);
      return {
        requests: rows.map((r) => ({ ...requestView(r), partner: { id: r.partner_id, name: r.full_name ?? null }, methodStatus: r.method_status ?? null })),
        limit: LIST_MAX,
      };
    },

    /** Interrupteur et seuils, pour l'équipe (permission « economie.retraits »). */
    async settings(actorId) {
      await accounts.requirePermission(actorId, "economie.retraits");
      return { enabled: await isOpen(), limits: await limitsOf(), manual: false, provider: false };
    },

    /** Ouvre ou coupe les demandes de retrait. Superadmin seul (« economie.modules », non délégable), confirmation, journal d'audit. */
    async setEnabled(actorId, value, { confirm = false } = {}) {
      await accounts.requirePermission(actorId, "economie.modules");
      if (typeof value !== "boolean") throw badRequest("Valeur attendue : vrai ou faux.");
      if (confirm !== true) throw badRequest("Confirmation requise.");
      return db.transaction(async (tx) => {
        await tx.query(
          `insert into ika_superadmin_settings (key, value, updated_by) values ($1, $2, $3)
           on conflict (key) do update set value = excluded.value, updated_at = now(), updated_by = excluded.updated_by`,
          [SWITCH_KEY, JSON.stringify({ enabled: value }), actorId]);
        await accounts.audit(actorId, value ? "PAYOUTS_ENABLED" : "PAYOUTS_DISABLED", null, `Demandes de retrait ${value ? "ouvertes" : "coupées"}`, tx);
        return { enabled: value };
      });
    },

    /** Règle les seuils d'une devise. Superadmin seul, confirmation, journal d'audit (avant et après). */
    async setLimit(actorId, currency, body = {}, { confirm = false } = {}) {
      await accounts.requirePermission(actorId, "economie.modules");
      const cur = String(currency ?? "").trim().toUpperCase();
      if (!CURRENCY.test(cur)) throw badRequest("Devise invalide.");
      const next = validLimit({ min: body.min, max: body.max, secondApproval: body.secondApproval });
      if (!next) throw badRequest("Seuils invalides : entiers positifs, minimum ≤ maximum, seconde validation ≤ maximum.");
      if (confirm !== true) throw badRequest("Confirmation requise.");
      return db.transaction(async (tx) => {
        await tx.query("select pg_advisory_xact_lock(hashtext($1))", [LIMITS_KEY]);
        const current = normalizeLimits(await setting(tx, LIMITS_KEY));
        const after = { ...current, [cur]: next };
        await tx.query(
          `insert into ika_superadmin_settings (key, value, updated_by) values ($1, $2, $3)
           on conflict (key) do update set value = excluded.value, updated_at = now(), updated_by = excluded.updated_by`,
          [LIMITS_KEY, JSON.stringify(after), actorId]);
        await accounts.audit(actorId, "PAYOUT_LIMITS", null, JSON.stringify({ currency: cur, before: current[cur] ?? null, after: next }), tx);
        return { limits: after };
      });
    },
  };
}
