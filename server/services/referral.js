// Programme des apporteurs d'affaires (Phase 4, cahier §14). Distinct de l'annuaire des partenaires (partners.js).
// Socle : migrations 104 et 105, règles pures server/lib/referral-rules.js. Premier apporteur prioritaire ; commissions créées seulement
// sur un résultat vérifiable (demande annonceur approuvée, première commande payée d'une agence) puis validées à la main ; AUCUN versement
// ici (Phase 5). Aucun multiniveau. Monétisation fermée (général ou module REFERRAL) = programme fermé.
import { newId } from "../lib/security.js";
import { badRequest, conflict, forbidden, notFound } from "../lib/errors.js";
import { normalizePhone } from "../lib/rules.js";
import { resolveCountry } from "../lib/places.js";
import {
  ACTIVITIES, ACTIVITY_CODES, SETTINGS_KEY, ATTRIBUTION_DAYS_MAX, attributionDays, canMoveCommission, COMMISSION_TRANSITIONS,
  commissionDue, generateCode, normalizeCode, rateErrors, resolveClaim, validUntil,
} from "../lib/referral-rules.js";

const str = (v, max) => String(v ?? "").trim().slice(0, max);
const iso = (d) => (d instanceof Date ? d.toISOString() : d ?? null);
const num = (v) => Number(v);
const REASONS = Object.freeze({
  FIRST_WINS: "Prospect déjà attribué à un autre apporteur (règle : premier apporteur).",
  CONTESTED: "L'attribution de ce prospect est contestée.",
  SELF: "Un apporteur ne peut pas se parrainer lui-même.",
});

const partnerView = (p) => ({
  id: p.id, userId: p.user_id, code: p.status === "PENDING" || p.status === "REJECTED" ? null : p.code, status: p.status, name: p.full_name, phone: p.phone,
  country: p.country_code, city: p.city, address: p.address, activityType: p.activity_type, payoutMethod: p.payout_method,
  termsVersion: p.terms_version, termsAcceptedAt: iso(p.terms_accepted_at), decidedAt: iso(p.decided_at), decisionNote: p.decision_note, createdAt: iso(p.created_at),
});
const commissionView = (c) => ({
  id: c.id, partnerId: c.partner_id, partnerName: c.partner_name, activity: c.activity, activityLabel: ACTIVITIES[c.activity] ?? c.activity,
  sourceType: c.source_type, amount: num(c.amount), currency: c.currency, status: c.status, note: c.note, decidedAt: iso(c.decided_at), createdAt: iso(c.created_at),
});

export function createReferrals({ db, accounts, monetization, superadminSettings, moderationAudit = null, notify = null, logger = null, journal = null }) {
  async function settings() {
    const v = (await superadminSettings.get(SETTINGS_KEY)) ?? {};
    const version = Number(v.rulesVersion);
    const text = typeof v.rulesText === "string" ? v.rulesText : "";
    // Aucun règlement n'est rédigé à la place du propriétaire : sans texte, les inscriptions restent fermées.
    return { attributionDays: attributionDays(v), rulesVersion: text && Number.isInteger(version) && version >= 1 ? version : 0, rulesText: text };
  }
  /** Programme ouvert : monétisation allumée en général ET module REFERRAL allumé. */
  const programOpen = async () => { const c = await monetization.config(); return c.enabled === true && c.modules.REFERRAL === true; };
  /** Un apporteur agit seulement si le Monetization Manager l'autorise (catégorie « Partenaire » comprise). */
  const partnerOpen = async (userId) => (await programOpen()) && (await monetization.moduleOpen(userId, "REFERRAL")) === true;

  const event = async (q, { partnerId, prospectUserId = null, attributionId = null, kind, actorId = null, note = "" }) => {
    const id = newId("rev");
    await q.query("insert into ika_referral_events (id, partner_id, prospect_user_id, attribution_id, kind, note, actor_id, created_at) values ($1,$2,$3,$4,$5,$6,$7, clock_timestamp())",
      [id, partnerId, prospectUserId, attributionId, kind, str(note, 500), actorId]);
    return id;
  };
  const audit = (actorId, action, targetId, details, q = db) => moderationAudit?.log(actorId, { action, targetType: "referral", targetId, details }, q);
  const tell = (userId, title, body) => Promise.resolve(notify?.(userId, { kind: "REFERRAL", title, body, link: "" })).catch(() => undefined);
  const lockProspect = (tx, prospectUserId) => tx.query("select pg_advisory_xact_lock(hashtext($1))", [`referral:${prospectUserId}`]);
  const currentOf = async (tx, prospectUserId) =>
    (await tx.query("select * from ika_referral_attributions where prospect_user_id = $1 and status in ('ACTIVE', 'CONTESTED') for update", [prospectUserId]))[0] ?? null;

  async function insertAttribution(tx, partnerId, prospectUserId, origin, days) {
    const id = newId("rat");
    const [{ now }] = await tx.query("select now() as now");
    const [row] = await tx.query(
      "insert into ika_referral_attributions (id, partner_id, prospect_user_id, origin, attributed_at, valid_until) values ($1,$2,$3,$4,$5,$6) returning *",
      [id, partnerId, prospectUserId, origin, now, validUntil(now, days)]);
    return row;
  }

  /** Revendication d'un prospect : verrou par prospect, règle pure resolveClaim, refus toujours journalisé (pour la contestation). */
  async function attribute(partner, prospectUserId, origin) {
    const { attributionDays: days } = await settings();
    return db.transaction(async (tx) => {
      await lockProspect(tx, prospectUserId);
      const cur = await currentOf(tx, prospectUserId);
      const { outcome, reason } = resolveClaim({
        existing: cur && { partnerId: cur.partner_id, status: cur.status, validUntil: cur.valid_until },
        partnerId: partner.id, partnerUserId: partner.user_id, prospectUserId,
      });
      if (outcome === "KEPT") return { outcome, reason: null };
      if (outcome === "REJECTED") {
        const [seen] = await tx.query("select 1 as x from ika_referral_events where partner_id = $1 and prospect_user_id = $2 and kind = 'CLAIM_REJECTED' limit 1", [partner.id, prospectUserId]);
        if (!seen) await event(tx, { partnerId: partner.id, prospectUserId, attributionId: cur?.id ?? null, kind: "CLAIM_REJECTED", note: REASONS[reason] ?? reason });
        return { outcome, reason };
      }
      if (cur) await tx.query("update ika_referral_attributions set status = 'EXPIRED', updated_at = now() where id = $1", [cur.id]);
      const row = await insertAttribution(tx, partner.id, prospectUserId, origin, days);
      await event(tx, { partnerId: partner.id, prospectUserId, attributionId: row.id, kind: "ATTRIBUTED", note: `Origine : ${origin}` });
      return { outcome, reason: null, validUntil: iso(row.valid_until) };
    });
  }

  async function activePartnerByCode(value) {
    const code = normalizeCode(value);
    if (!code) return null;
    const [p] = await db.query("select * from ika_referral_partners where code = $1 and status = 'ACTIVE'", [code]);
    return p && (await partnerOpen(p.user_id)) ? p : null;
  }

  /** Un compte qui a déjà produit un résultat (annonceur approuvé ou commande payée) ne peut plus être revendiqué après coup. */
  const hasResult = async (userId) => (await db.query(
    `select 1 as x where exists (select 1 from ika_advertiser_applications where user_id = $1 and status = 'APPROVED')
        or exists (select 1 from ika_commercial_orders where user_id = $1 and paid_at is not null and total_amount > 0)`, [userId])).length > 0;

  /**
   * Commission POTENTIELLE pour un résultat vérifiable. Rien si le programme est fermé, l'apporteur inactif, l'attribution absente
   * ou expirée, ou le barème inactif. Le montant est copié du barème. Une seule par activité et par prospect.
   */
  async function createCommission({ activity, prospectUserId, sourceType, sourceId, country = null }) {
    return db.transaction(async (tx) => {
      await lockProspect(tx, prospectUserId);
      const cur = await currentOf(tx, prospectUserId);
      if (!cur) return null;
      const [partner] = await tx.query("select * from ika_referral_partners where id = $1", [cur.partner_id]);
      if (partner.status !== "ACTIVE" || !(await partnerOpen(partner.user_id))) return null;
      const cc = country ?? partner.country_code;
      const [rate] = await tx.query("select * from ika_referral_rates where activity = $1 and country_code = $2", [activity, cc]);
      const [c] = await tx.query("select currency, active from ika_countries where code = $1", [cc]);
      const [{ now }] = await tx.query("select now() as now");
      const due = commissionDue({
        activity, occurredAt: now,
        attribution: { status: cur.status, attributedAt: cur.attributed_at, validUntil: cur.valid_until },
        rate: rate && { amount: num(rate.amount), currency: rate.currency, active: rate.active },
        currency: c?.active ? c.currency : null,
      });
      if (!due.due) return null;
      const [row] = await tx.query(
        `insert into ika_referral_commissions (id, partner_id, attribution_id, activity, prospect_user_id, source_type, source_id, amount, currency, rate_snapshot)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) on conflict (activity, prospect_user_id) where status <> 'CANCELLED' do nothing returning *`,
        [newId("rco"), partner.id, cur.id, activity, prospectUserId, sourceType, sourceId, due.amount, due.currency,
          JSON.stringify({ activity, country: cc, amount: due.amount, currency: due.currency })]);
      if (!row) return null;
      await event(tx, { partnerId: partner.id, prospectUserId, attributionId: cur.id, kind: "COMMISSION_PENDING", note: `${ACTIVITIES[activity]} : ${due.amount} ${due.currency}` });
      return commissionView(row);
    });
  }

  // Les raccords ne font jamais échouer l'opération principale (inscription, approbation, paiement) : l'échec est seulement journalisé.
  const bestEffort = async (what, fn) => {
    try { return await fn(); } catch (error) { logger?.error?.(`referral_${what}_failed`, { message: error?.message }); return null; }
  };

  async function dashboard(p) {
    const [attrs, comms, events, disputes] = await Promise.all([
      db.query("select id, origin, status, attributed_at, valid_until from ika_referral_attributions where partner_id = $1 order by attributed_at desc limit 200", [p.id]),
      db.query("select * from ika_referral_commissions where partner_id = $1 order by created_at desc limit 200", [p.id]),
      db.query("select id, kind, note, created_at from ika_referral_events where partner_id = $1 order by created_at desc limit 100", [p.id]),
      db.query("select id, claim_event_id, commission_id, status, decision_note, created_at from ika_referral_disputes where partner_id = $1 order by created_at desc limit 100", [p.id]),
    ]);
    const running = (a) => a.status === "ACTIVE" && new Date(a.valid_until) > new Date();
    const sums = (status) => {
      const out = {};
      for (const c of comms.filter((x) => x.status === status)) out[c.currency] = (out[c.currency] ?? 0) + num(c.amount);
      return Object.entries(out).map(([currency, total]) => ({ currency, total }));
    };
    const brought = (activity) => comms.filter((c) => c.activity === activity && c.status !== "CANCELLED").length;
    return {
      partner: partnerView(p),
      counts: { owners: brought("OWNER_REFERRED"), agencies: brought("AGENCY_CLIENT"), openFiles: attrs.filter(running).length },
      commissions: { pending: sums("PENDING"), validated: sums("VALIDATED"), blocked: sums("BLOCKED") },
      paymentsReceived: [], // Phase 5 : portefeuille et retraits
      // Aucune identité ni coordonnée des prospects n'est transmise à l'apporteur.
      attributions: attrs.map((a) => ({ id: a.id, origin: a.origin, status: a.status === "ACTIVE" && !running(a) ? "EXPIRED" : a.status, attributedAt: iso(a.attributed_at), validUntil: iso(a.valid_until) })),
      commissionList: comms.map(commissionView),
      disputes: disputes.map((d) => ({ id: d.id, claimId: d.claim_event_id, commissionId: d.commission_id, status: d.status, decisionNote: d.decision_note, createdAt: iso(d.created_at) })),
      history: events.map((e) => ({ id: e.id, kind: e.kind, note: e.note, at: iso(e.created_at) })),
    };
  }

  return {
    settings,
    programOpen,

    /** Règlement, barèmes actifs et état du programme (page publique « Devenir apporteur »). */
    async rules() {
      const [s, open, rates] = await Promise.all([settings(), programOpen(),
        db.query("select activity, country_code, currency, amount from ika_referral_rates where active order by country_code, activity")]);
      return {
        open: open && s.rulesVersion > 0, attributionDays: s.attributionDays, rulesVersion: s.rulesVersion, rulesText: s.rulesText,
        rates: rates.map((r) => ({ activity: r.activity, label: ACTIVITIES[r.activity], country: r.country_code, currency: r.currency, amount: num(r.amount) })),
      };
    },

    /** Demande d'inscription d'un compte existant ; validation manuelle par l'équipe. */
    async apply(userId, body = {}) {
      await accounts.requireActive(userId);
      if (!(await programOpen())) throw forbidden("Le programme des apporteurs est fermé pour le moment.");
      const s = await settings();
      if (!s.rulesVersion) throw forbidden("Le règlement des apporteurs n'est pas encore publié.");
      if (Number(body.rulesVersion) !== s.rulesVersion) throw badRequest("Acceptez le règlement en vigueur pour continuer.");
      const name = str(body.name, 120); const city = str(body.city, 80); const activity = str(body.activityType, 80);
      const phone = normalizePhone(str(body.phone, 30));
      const country = resolveCountry(str(body.country, 2).toUpperCase());
      if (name.length < 2) throw badRequest("Indiquez votre nom.");
      if (!phone) throw badRequest("Numéro de téléphone invalide.");
      if (!country) throw badRequest("Pays inconnu ou désactivé.");
      if (!city) throw badRequest("Indiquez votre ville.");
      if (activity.length < 2) throw badRequest("Indiquez votre type d'activité.");
      const values = [name, phone, country, city, str(body.address, 200), activity, str(body.payoutMethod, 40), s.rulesVersion];
      return db.transaction(async (tx) => {
        await tx.query("select pg_advisory_xact_lock(hashtext($1))", [`referral-apply:${userId}`]);
        const [existing] = await tx.query("select * from ika_referral_partners where user_id = $1 for update", [userId]);
        if (existing && existing.status !== "REJECTED") throw conflict("Vous avez déjà une inscription d'apporteur.");
        let row;
        if (existing) {
          [row] = await tx.query(
            `update ika_referral_partners set full_name=$2, phone=$3, country_code=$4, city=$5, address=$6, activity_type=$7, payout_method=$8, terms_version=$9,
               terms_accepted_at=now(), status='PENDING', decided_by=null, decided_at=null, decision_note='', updated_at=now() where id = $1 returning *`,
            [existing.id, ...values]);
        } else {
          let code = generateCode();
          while ((await tx.query("select 1 as x from ika_referral_partners where code = $1", [code])).length) code = generateCode();
          [row] = await tx.query(
            `insert into ika_referral_partners (id, user_id, code, full_name, phone, country_code, city, address, activity_type, payout_method, terms_version)
             values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) returning *`, [newId("rpa"), userId, code, ...values]);
        }
        await event(tx, { partnerId: row.id, kind: "APPLIED", actorId: userId, note: `Règlement v${s.rulesVersion} accepté` });
        return partnerView(row);
      });
    },

    /** Espace personnel (§14.7). Sans inscription : état du programme seulement. */
    async me(userId) {
      const [p] = await db.query("select * from ika_referral_partners where user_id = $1", [userId]);
      if (!p) return { partner: null, open: await programOpen() };
      return { ...(await dashboard(p)), open: await partnerOpen(userId) };
    },

    /** Lien ou code utilisé à l'inscription. Sans effet si le code est inconnu, l'apporteur inactif ou le programme fermé. */
    async claimAtSignup(newUserId, code, origin = "LINK") {
      return bestEffort("signup", async () => {
        const p = await activePartnerByCode(code);
        return p ? attribute(p, newUserId, origin === "CODE" ? "CODE" : "LINK") : null;
      });
    },

    /** Code saisi après l'inscription par le prospect lui-même, tant qu'il n'a produit aucun résultat. */
    async claim(userId, code) {
      await accounts.requireActive(userId);
      if (!(await programOpen())) throw forbidden("Le programme des apporteurs est fermé pour le moment.");
      const p = await activePartnerByCode(code);
      if (!p) throw notFound("Code de parrainage inconnu ou inactif.");
      if (p.user_id === userId) throw badRequest(REASONS.SELF);
      if (await hasResult(userId)) throw conflict("Votre compte est déjà client : un code de parrainage ne peut plus être ajouté.");
      const out = await attribute(p, userId, "CODE");
      if (out.outcome === "REJECTED") throw conflict("Votre compte est déjà rattaché à un apporteur.");
      return { ok: true };
    },

    /** Résultat vérifiable : demande annonceur d'un particulier approuvée (« propriétaire vérifié apporté »). */
    async onAdvertiserApproved(application) {
      if (application.type !== "PARTICULIER") return null;
      return bestEffort("advertiser", () => createCommission({ activity: "OWNER_REFERRED", prospectUserId: application.user_id, sourceType: "ADVERTISER_APPLICATION", sourceId: application.id }));
    },

    /** Résultat vérifiable : PREMIÈRE commande payante confirmée d'un compte dont la demande annonceur « agence » est approuvée. */
    async onOrderPaid(orderId) {
      return bestEffort("order", async () => {
        const [o] = await db.query("select * from ika_commercial_orders where id = $1", [orderId]);
        if (!o || !o.paid_at || num(o.total_amount) <= 0 || !["PAID", "ACTIVATED"].includes(o.status)) return null;
        const [app] = await db.query("select type from ika_advertiser_applications where user_id = $1 and status = 'APPROVED' order by created_at desc limit 1", [o.user_id]);
        if (app?.type !== "AGENCE") return null;
        const earlier = await db.query("select 1 as x from ika_commercial_orders where user_id = $1 and id <> $2 and total_amount > 0 and paid_at is not null and paid_at < $3 limit 1", [o.user_id, o.id, o.paid_at]);
        if (earlier.length) return null;
        return createCommission({ activity: "AGENCY_CLIENT", prospectUserId: o.user_id, sourceType: "ORDER", sourceId: o.id, country: o.country_code });
      });
    },

    /** Commande remboursée, dans la transaction du remboursement : la commission qu'elle a produite est bloquée. */
    async onOrderRefunded(tx, orderId) {
      const rows = await tx.query(
        "update ika_referral_commissions set status = 'BLOCKED', note = 'Commande remboursée' where source_type = 'ORDER' and source_id = $1 and status in ('PENDING', 'VALIDATED') returning id, partner_id, attribution_id", [orderId]);
      for (const c of rows) {
        await event(tx, { partnerId: c.partner_id, attributionId: c.attribution_id, kind: "COMMISSION_BLOCKED", note: "Commande remboursée" });
        // Commission déjà versée au solde (TASK-012 étape 2) : reprise par écriture négative liée, dans la transaction du remboursement.
        await journal?.sync(tx, c.id, { note: "Commande remboursée" });
      }
    },

    /** Contestation d'une revendication refusée ou d'une commission bloquée ou annulée. */
    async dispute(userId, { claimId = null, commissionId = null, reason } = {}) {
      await accounts.requireActive(userId);
      const [p] = await db.query("select * from ika_referral_partners where user_id = $1 and status = 'ACTIVE'", [userId]);
      if (!p) throw forbidden("Votre inscription d'apporteur n'est pas active.");
      const why = str(reason, 2000);
      if (why.length < 10) throw badRequest("Expliquez le motif de la contestation (10 caractères au moins).");
      if (Boolean(claimId) === Boolean(commissionId)) throw badRequest("Contestez une revendication refusée OU une commission.");
      if (claimId) {
        const [e] = await db.query("select 1 as x from ika_referral_events where id = $1 and partner_id = $2 and kind = 'CLAIM_REJECTED'", [claimId, p.id]);
        if (!e) throw notFound("Revendication introuvable.");
      } else {
        const [c] = await db.query("select status from ika_referral_commissions where id = $1 and partner_id = $2", [commissionId, p.id]);
        if (!c) throw notFound("Commission introuvable.");
        if (!["BLOCKED", "CANCELLED"].includes(c.status)) throw conflict("Seule une commission bloquée ou annulée peut être contestée.");
      }
      const id = newId("rdi");
      try {
        await db.transaction(async (tx) => {
          await tx.query("insert into ika_referral_disputes (id, partner_id, claim_event_id, commission_id, reason) values ($1,$2,$3,$4,$5)", [id, p.id, claimId, commissionId, why]);
          await event(tx, { partnerId: p.id, kind: "DISPUTE_OPENED", actorId: userId, note: why });
        });
      } catch (error) {
        if (error?.code === "23505") throw conflict("Une contestation est déjà en cours.");
        throw error;
      }
      return { id, status: "OPEN" };
    },

    // ---------- Owner Center ----------
    async adminOverview(actorId) {
      await accounts.requirePermission(actorId, "economie.partenaires");
      const [s, open, partners, rates, comms, disputes] = await Promise.all([
        settings(), programOpen(),
        db.query("select * from ika_referral_partners order by (status = 'PENDING') desc, created_at desc limit 200"),
        db.query("select * from ika_referral_rates order by country_code, activity"),
        db.query(`select c.*, r.full_name as partner_name from ika_referral_commissions c join ika_referral_partners r on r.id = c.partner_id
                   order by (c.status = 'PENDING') desc, c.created_at desc limit 200`),
        db.query(`select d.*, r.full_name as partner_name, e.note as claim_note from ika_referral_disputes d join ika_referral_partners r on r.id = d.partner_id
                    left join ika_referral_events e on e.id = d.claim_event_id order by (d.status = 'OPEN') desc, d.created_at desc limit 100`),
      ]);
      return {
        open, settings: s,
        activities: ACTIVITY_CODES.map((code) => ({ code, label: ACTIVITIES[code] })),
        partners: partners.map(partnerView),
        rates: rates.map((r) => ({ activity: r.activity, country: r.country_code, currency: r.currency, amount: num(r.amount), active: r.active })),
        commissions: comms.map(commissionView),
        disputes: disputes.map((d) => ({ id: d.id, partnerName: d.partner_name, claimId: d.claim_event_id, claimNote: d.claim_note ?? null, commissionId: d.commission_id, reason: d.reason, status: d.status, decisionNote: d.decision_note, createdAt: iso(d.created_at) })),
      };
    },

    async saveSettings(actorId, { attributionDays: days, rulesText } = {}) {
      await accounts.requirePermission(actorId, "economie.partenaires");
      const cur = await settings();
      const nextDays = Number(days ?? cur.attributionDays);
      if (!Number.isInteger(nextDays) || nextDays < 1 || nextDays > ATTRIBUTION_DAYS_MAX) throw badRequest(`Durée de validité : de 1 à ${ATTRIBUTION_DAYS_MAX} jours.`);
      const text = rulesText === undefined || rulesText === null ? cur.rulesText : str(rulesText, 5000);
      if (text !== cur.rulesText && text.length < 20) throw badRequest("Règlement trop court.");
      const next = { attributionDays: nextDays, rulesText: text, rulesVersion: text !== cur.rulesText ? cur.rulesVersion + 1 : cur.rulesVersion };
      return db.transaction(async (tx) => {
        await superadminSettings.set(actorId, SETTINGS_KEY, next, { tx });
        await audit(actorId, "REFERRAL_SETTINGS", SETTINGS_KEY, { before: cur, after: next }, tx);
        return next;
      });
    },

    /** Barème par activité et par pays ; la devise est celle du pays, jamais saisie. Activation confirmée explicitement. */
    async saveRate(actorId, { activity, country, amount, active, confirm = false } = {}) {
      await accounts.requirePermission(actorId, "economie.tarifs");
      const code = str(activity, 40).toUpperCase(); const cc = str(country, 2).toUpperCase();
      const [c] = await db.query("select currency, active from ika_countries where code = $1", [cc]);
      if (!c?.active) throw badRequest("Pays inconnu ou désactivé.");
      const [before] = await db.query("select * from ika_referral_rates where activity = $1 and country_code = $2", [code, cc]);
      const value = amount === undefined ? num(before?.amount ?? 0) : amount;
      const errors = rateErrors({ activity: code, country: cc, currency: c.currency, amount: value });
      if (errors.length) throw badRequest(errors.join(" "));
      const on = active === undefined ? before?.active === true : active === true;
      if (on && before?.active !== true && confirm !== true) throw badRequest("Activation : une confirmation explicite est obligatoire.");
      if (on && value === 0) throw badRequest("Une rémunération active doit avoir un montant.");
      return db.transaction(async (tx) => {
        const [countryRow] = await tx.query("select currency, active from ika_countries where code = $1", [cc]);
        if (!countryRow?.active) throw badRequest("Pays inconnu ou désactivé.");
        const [before] = await tx.query("select * from ika_referral_rates where activity = $1 and country_code = $2", [code, cc]);
        const value = amount === undefined ? num(before?.amount ?? 0) : amount;
        const errors = rateErrors({ activity: code, country: cc, currency: countryRow.currency, amount: value });
        if (errors.length) throw badRequest(errors.join(" "));
        const on = active === undefined ? before?.active === true : active === true;
        if (on && before?.active !== true && confirm !== true) throw badRequest("Activation : une confirmation explicite est obligatoire.");
        if (on && value === 0) throw badRequest("Une rémunération active doit avoir un montant.");
        await tx.query(
          `insert into ika_referral_rates (activity, country_code, currency, amount, active, updated_by) values ($1,$2,$3,$4,$5,$6)
           on conflict (activity, country_code) do update set currency = excluded.currency, amount = excluded.amount, active = excluded.active, updated_by = excluded.updated_by, updated_at = now()`,
          [code, cc, countryRow.currency, value, on, actorId]);
        const after = { activity: code, country: cc, currency: countryRow.currency, amount: value, active: on };
        await audit(actorId, "REFERRAL_RATE", `${code}:${cc}`, { before: before ? { amount: num(before.amount), active: before.active } : null, after }, tx);
        return after;
      });
    },

    async decidePartner(actorId, partnerId, { action, note = "" } = {}) {
      await accounts.requirePermission(actorId, "economie.partenaires");
      const rule = {
        APPROVE: { from: "PENDING", to: "ACTIVE", title: "Inscription d'apporteur validée" },
        REJECT: { from: "PENDING", to: "REJECTED", title: "Inscription d'apporteur refusée" },
        SUSPEND: { from: "ACTIVE", to: "SUSPENDED", title: "Compte d'apporteur suspendu" },
        REINSTATE: { from: "SUSPENDED", to: "ACTIVE", title: "Compte d'apporteur rétabli" },
      }[action];
      if (!rule) throw badRequest("Action inconnue.");
      const why = str(note, 500);
      if (["REJECT", "SUSPEND"].includes(action) && why.length < 5) throw badRequest("Indiquez le motif.");
      const row = await db.transaction(async (tx) => {
        const [p] = await tx.query("select * from ika_referral_partners where id = $1 for update", [str(partnerId, 80)]);
        if (!p) throw notFound("Inscription introuvable.");
        if (p.status !== rule.from) throw conflict("Action impossible dans l'état actuel de l'inscription.");
        const [r] = await tx.query("update ika_referral_partners set status = $2, decided_by = $3, decided_at = now(), decision_note = $4, updated_at = now() where id = $1 returning *", [p.id, rule.to, actorId, why]);
        await event(tx, { partnerId: p.id, kind: `PARTNER_${rule.to}`, actorId, note: why });
        await audit(actorId, "REFERRAL_PARTNER", r.id, { action, note: why }, tx);
        return r;
      });
      await tell(row.user_id, rule.title, action === "APPROVE" ? `Votre code : ${row.code}.` : why);
      return partnerView(row);
    },

    async decideCommission(actorId, commissionId, { to, note = "" } = {}) {
      await accounts.requirePermission(actorId, "economie.commissions");
      if (!Object.hasOwn(COMMISSION_TRANSITIONS, to)) throw badRequest("Statut inconnu.");
      const why = str(note, 500);
      if (["BLOCKED", "CANCELLED"].includes(to) && why.length < 5) throw badRequest("Indiquez le motif.");
      let row;
      try {
        row = await db.transaction(async (tx) => {
          const [c] = await tx.query("select * from ika_referral_commissions where id = $1 for update", [str(commissionId, 80)]);
          if (!c) throw notFound("Commission introuvable.");
          if (!canMoveCommission(c.status, to)) throw conflict("Changement de statut refusé.");
          // Une commande remboursée ne peut jamais redevenir payable.
          if (to === "VALIDATED" && c.source_type === "ORDER") {
            const [o] = await tx.query("select status from ika_commercial_orders where id = $1", [c.source_id]);
            if (o?.status === "REFUNDED") throw conflict("La commande à l'origine de cette commission a été remboursée.");
          }
          const [r] = await tx.query("update ika_referral_commissions set status = $2, decided_by = $3, decided_at = now(), note = $4 where id = $1 returning *", [c.id, to, actorId, why]);
          await event(tx, { partnerId: c.partner_id, attributionId: c.attribution_id, kind: `COMMISSION_${to}`, actorId, note: why });
          // Journal financier (TASK-012 étape 2) : validation = versement au solde si l'interrupteur « referral_journal » est ouvert ;
          // blocage après versement = reprise liée. Même transaction : une erreur annule la décision.
          await journal?.sync(tx, r.id, { actorId, note: why });
          await audit(actorId, "REFERRAL_COMMISSION", r.id, { to, note: why }, tx);
          return r;
        });
      } catch (error) {
        if (error?.code === "23505") throw conflict("Une autre commission existe déjà pour cette activité et ce prospect.");
        throw error;
      }
      const [p] = await db.query("select user_id from ika_referral_partners where id = $1", [row.partner_id]);
      await tell(p.user_id, { VALIDATED: "Commission validée", BLOCKED: "Commission bloquée", CANCELLED: "Commission annulée", PENDING: "Commission remise à l'étude" }[to], why || "Consultez votre espace apporteur.");
      return commissionView(row);
    },

    /**
     * Décision d'une contestation. Revendication acceptée : le prospect passe au contestataire et les commissions en attente de
     * l'ancien apporteur sont bloquées (une commission validée n'est jamais retirée en silence).
     * Commission acceptée : elle revient à l'étude.
     */
    async decideDispute(actorId, disputeId, { accept, note = "" } = {}) {
      await accounts.requirePermission(actorId, "economie.commissions");
      const why = str(note, 500);
      if (why.length < 5) throw badRequest("Indiquez la décision motivée.");
      const status = accept === true ? "ACCEPTED" : "REJECTED";
      const { attributionDays: days } = await settings();
      try {
        await db.transaction(async (tx) => {
          const [d] = await tx.query("select * from ika_referral_disputes where id = $1 for update", [str(disputeId, 80)]);
          if (!d) throw notFound("Contestation introuvable.");
          if (d.status !== "OPEN") throw conflict("Contestation déjà tranchée.");
          if (accept === true && d.claim_event_id) {
            const [claim] = await tx.query("select prospect_user_id from ika_referral_events where id = $1", [d.claim_event_id]);
            const [partner] = await tx.query("select status from ika_referral_partners where id = $1", [d.partner_id]);
            if (partner.status !== "ACTIVE") throw conflict("Cet apporteur n'est plus actif.");
            await lockProspect(tx, claim.prospect_user_id);
            const cur = await currentOf(tx, claim.prospect_user_id);
            if (cur && cur.partner_id !== d.partner_id) {
              await tx.query("update ika_referral_attributions set status = 'CANCELLED', decision_note = $2, decided_by = $3, updated_at = now() where id = $1", [cur.id, why, actorId]);
              await tx.query("update ika_referral_commissions set status = 'BLOCKED', note = 'Attribution retirée après contestation', decided_by = $2, decided_at = now() where attribution_id = $1 and status = 'PENDING'", [cur.id, actorId]);
              await event(tx, { partnerId: cur.partner_id, prospectUserId: claim.prospect_user_id, attributionId: cur.id, kind: "ATTRIBUTION_WITHDRAWN", actorId, note: why });
            }
            if (!cur || cur.partner_id !== d.partner_id) {
              const row = await insertAttribution(tx, d.partner_id, claim.prospect_user_id, "STAFF", days);
              await event(tx, { partnerId: d.partner_id, prospectUserId: claim.prospect_user_id, attributionId: row.id, kind: "ATTRIBUTED", actorId, note: `Contestation acceptée : ${why}` });
            }
          }
          if (accept === true && d.commission_id) {
            const [c] = await tx.query("select * from ika_referral_commissions where id = $1 for update", [d.commission_id]);
            if (canMoveCommission(c.status, "PENDING")) {
              await tx.query("update ika_referral_commissions set status = 'PENDING', note = $2, decided_by = $3, decided_at = now() where id = $1", [c.id, why, actorId]);
              await event(tx, { partnerId: c.partner_id, attributionId: c.attribution_id, kind: "COMMISSION_PENDING", actorId, note: why });
            }
          }
          await tx.query("update ika_referral_disputes set status = $2, decided_by = $3, decided_at = now(), decision_note = $4 where id = $1", [d.id, status, actorId, why]);
          await event(tx, { partnerId: d.partner_id, kind: `DISPUTE_${status}`, actorId, note: why });
          await audit(actorId, "REFERRAL_DISPUTE", d.id, { status, note: why }, tx);
        });
      } catch (error) {
        if (error?.code === "23505") throw conflict("Une autre commission existe déjà pour cette activité et ce prospect.");
        throw error;
      }
      return { id: str(disputeId, 80), status };
    },
  };
}
