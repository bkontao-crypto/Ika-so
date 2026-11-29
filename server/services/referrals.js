// Programme des apporteurs d'affaires (Phase 4, cahier §14). Distinct de l'annuaire des partenaires (partners.js).
// Décisions du propriétaire (29/11/2026) : premier apporteur prioritaire ; attribution valable 90 jours par défaut (réglable) ;
// commissions validées à la main ; aucun paiement ici (Phase 5). Aucun multiniveau : pas de parrain enregistré pour un partenaire,
// aucune activité ne rémunère un recrutement. Monétisation fermée (général ou module REFERRAL) = programme fermé.
import { newId } from "../lib/security.js";
import { badRequest, conflict, forbidden, notFound } from "../lib/errors.js";
import { normalizePhone } from "../lib/rules.js";
import { resolveCountry } from "../lib/places.js";
import { COMMISSION_TRANSITIONS, PAYOUT_METHODS, PROSPECT_TYPES, REFERRAL_KEY, canMoveCommission, decidePriority, isCode, makeCode, normalizeSettings } from "../lib/referral.js";

const str = (v, max) => String(v ?? "").trim().slice(0, max);
const iso = (d) => (d instanceof Date ? d.toISOString() : d ?? null);
const num = (v) => Number(v);

const partnerView = (p) => p && ({
  id: p.id, userId: p.user_id, code: p.code, status: p.status, name: p.name, phone: p.phone, email: p.email, country: p.country_code, city: p.city,
  address: p.address, activityType: p.activity_type, documents: p.documents, payoutMethod: p.payout_method, payoutDetails: p.payout_details,
  rulesVersion: p.rules_version, rulesAcceptedAt: iso(p.rules_accepted_at), reviewedAt: iso(p.reviewed_at), reviewNote: p.review_note, createdAt: iso(p.created_at),
});
const attributionView = (a) => ({
  id: a.id, partnerId: a.partner_id, prospect: a.prospect_label || (a.prospect_user_id ? "Compte inscrit" : a.prospect_key.replace(/^phone:/, "")),
  prospectUserId: a.prospect_user_id, prospectType: a.prospect_type, origin: a.origin, status: a.status,
  expired: a.status === "ACTIVE" && new Date(a.expires_at) <= new Date(), priorityNote: a.priority_note, expiresAt: iso(a.expires_at), createdAt: iso(a.created_at),
  partnerName: a.partner_name,
});
const commissionView = (c) => ({
  id: c.id, attributionId: c.attribution_id, partnerId: c.partner_id, activity: c.activity_code, activityLabel: c.activity_label, listingId: c.listing_id,
  evidence: c.evidence, amount: num(c.amount), currency: c.currency, status: c.status, decisionNote: c.decision_note, decidedAt: iso(c.decided_at), createdAt: iso(c.created_at),
  partnerName: c.partner_name, prospect: c.prospect_label,
});

export function createReferrals({ db, accounts, monetization, superadminSettings, moderationAudit = null, notify = null }) {
  const settings = async () => normalizeSettings(await superadminSettings.get(REFERRAL_KEY));
  /** Programme ouvert : monétisation allumée en général ET module REFERRAL allumé. */
  const programOpen = async () => { const c = await monetization.config(); return c.enabled === true && c.modules.REFERRAL === true; };
  /** Un partenaire agit seulement si le Monetization Manager l'autorise (catégorie « Partenaire » comprise). */
  const partnerOpen = async (userId) => (await programOpen()) && (await monetization.moduleOpen(userId, "REFERRAL")) === true;
  const event = (q, partnerId, subjectType, subjectId, action, actorId, note = "") => q.query(
    "insert into ika_referral_events (id, partner_id, subject_type, subject_id, action, actor_id, note) values ($1,$2,$3,$4,$5,$6,$7)",
    [newId("rev"), partnerId, subjectType, subjectId, action, actorId, str(note, 500)]);
  const audit = (actorId, action, targetId, details) => moderationAudit?.log(actorId, { action, targetType: "referral", targetId, details });
  const tell = (userId, title, body) => notify?.(userId, { kind: "REFERRAL", title, body, link: "#/apporteur" }).catch(() => {});

  async function myPartner(userId, { approved = true } = {}) {
    const [p] = await db.query("select * from ika_referral_partners where user_id = $1", [userId]);
    if (!p) throw notFound("Vous n'êtes pas inscrit au programme des apporteurs.");
    if (approved && p.status !== "APPROVED") throw forbidden("Votre inscription d'apporteur n'est pas validée.");
    if (approved && !(await partnerOpen(userId))) throw forbidden("Le programme des apporteurs est fermé pour le moment.");
    return p;
  }

  /**
   * Attribution d'un prospect (dans une transaction) : verrou par prospect, puis règle du premier apporteur.
   * La décision est enregistrée même quand l'apporteur perd (statut REJECTED + motif), pour la contestation.
   */
  async function claim(tx, partner, { key, userId = null, label = "", type = null, origin }) {
    await tx.query("select pg_advisory_xact_lock(hashtext($1))", [`referral:${key}`]);
    const rows = await tx.query(
      `select a.*, r.name as partner_name from ika_referral_attributions a join ika_referral_partners r on r.id = a.partner_id
        where a.prospect_key = $1 order by a.created_at, a.id`, [key]);
    const { decision, holder } = decidePriority(rows.map((a) => ({ id: a.id, partnerId: a.partner_id, status: a.status, expiresAt: a.expires_at, createdAt: a.created_at })), partner.id);
    if (decision === "SAME") return rows.find((a) => a.id === holder.id);
    const { attributionDays } = await settings();
    const id = newId("rat");
    const note = decision === "REJECTED"
      ? `Prospect déjà attribué à un autre apporteur depuis le ${new Date(holder.createdAt).toISOString().slice(0, 10)} (règle : premier apporteur).` : "";
    const [row] = await tx.query(
      `insert into ika_referral_attributions (id, partner_id, prospect_key, prospect_user_id, prospect_label, prospect_type, origin, status, priority_note, expires_at)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9, now() + ($10 || ' days')::interval) returning *`,
      [id, partner.id, key, userId, str(label, 120), type, origin, decision, note, String(attributionDays)]);
    await event(tx, partner.id, "ATTRIBUTION", id, decision === "ACTIVE" ? "ATTRIBUTED" : "PRIORITY_LOST", null, note || `Origine : ${origin}`);
    return row;
  }

  async function dashboard(p) {
    const [attrs, comms, events] = await Promise.all([
      db.query("select * from ika_referral_attributions where partner_id = $1 order by created_at desc limit 200", [p.id]),
      db.query(`select c.*, a.label as activity_label, t.prospect_label from ika_referral_commissions c join ika_referral_activities a on a.code = c.activity_code
                  join ika_referral_attributions t on t.id = c.attribution_id where c.partner_id = $1 order by c.created_at desc limit 200`, [p.id]),
      db.query("select subject_type, action, note, created_at from ika_referral_events where partner_id = $1 order by created_at desc limit 50", [p.id]),
    ]);
    const active = attrs.filter((a) => a.status === "ACTIVE");
    const byType = (t) => active.filter((a) => a.prospect_type === t).length;
    const sums = (status) => {
      const out = {};
      for (const c of comms.filter((x) => x.status === status)) out[c.currency] = (out[c.currency] ?? 0) + num(c.amount);
      return Object.entries(out).map(([currency, total]) => ({ currency, total }));
    };
    return {
      partner: partnerView(p),
      counts: {
        owners: byType("OWNER"), buyers: byType("BUYER"), tenants: byType("TENANT"), agencies: byType("AGENCY"),
        openFiles: active.filter((a) => new Date(a.expires_at) > new Date()).length,
        transactions: comms.filter((c) => ["RENTAL_CONCLUDED", "SALE_CONCLUDED"].includes(c.activity_code) && c.status !== "REJECTED").length,
      },
      commissions: { pending: sums("PENDING"), validated: sums("VALIDATED"), blocked: sums("BLOCKED") },
      paymentsReceived: [], // Phase 5 : portefeuille et retraits
      attributions: attrs.map(attributionView),
      commissionList: comms.map(commissionView),
      history: events.map((e) => ({ subject: e.subject_type, action: e.action, note: e.note, at: iso(e.created_at) })),
    };
  }

  return {
    settings,
    programOpen,

    /** Règlement, barème actif et état du programme (page publique « Devenir apporteur »). */
    async rules() {
      const [s, open, acts] = await Promise.all([settings(), programOpen(), db.query("select code, label, prospect_type, amount, currency from ika_referral_activities where active order by code")]);
      return { open, attributionDays: s.attributionDays, rulesVersion: s.rulesVersion, rulesText: s.rulesText,
        activities: acts.map((a) => ({ code: a.code, label: a.label, prospectType: a.prospect_type, amount: num(a.amount), currency: a.currency })) };
    },

    async apply(userId, body = {}) {
      await accounts.requireActive(userId);
      if (!(await programOpen())) throw forbidden("Le programme des apporteurs est fermé pour le moment.");
      const s = await settings();
      if (Number(body.rulesVersion) !== s.rulesVersion) throw badRequest("Acceptez le règlement en vigueur pour continuer.");
      const name = str(body.name, 120); const city = str(body.city, 80); const activity = str(body.activityType, 80);
      const phone = normalizePhone(str(body.phone, 30));
      const email = str(body.email, 254).toLowerCase();
      const country = resolveCountry(str(body.country, 2).toUpperCase());
      const payout = str(body.payoutMethod, 20).toUpperCase();
      if (name.length < 2) throw badRequest("Indiquez votre nom.");
      if (!phone) throw badRequest("Numéro de téléphone invalide.");
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw badRequest("Adresse e-mail invalide.");
      if (!country) throw badRequest("Pays inconnu ou désactivé.");
      if (city.length < 2) throw badRequest("Indiquez votre ville.");
      if (activity.length < 2) throw badRequest("Indiquez votre type d'activité.");
      if (!PAYOUT_METHODS.includes(payout)) throw badRequest("Moyen de paiement non autorisé.");
      const values = [name, phone, email, country, city, str(body.address, 200), activity, str(body.documents, 2000), payout, str(body.payoutDetails, 200), s.rulesVersion];
      return db.transaction(async (tx) => {
        const [existing] = await tx.query("select * from ika_referral_partners where user_id = $1 for update", [userId]);
        if (existing && existing.status !== "REJECTED") throw conflict("Vous avez déjà une inscription d'apporteur.");
        let row;
        if (existing) {
          [row] = await tx.query(
            `update ika_referral_partners set name=$2, phone=$3, email=$4, country_code=$5, city=$6, address=$7, activity_type=$8, documents=$9, payout_method=$10,
               payout_details=$11, rules_version=$12, rules_accepted_at=now(), status='PENDING', reviewed_by=null, reviewed_at=null, review_note='', updated_at=now()
             where id = $1 returning *`, [existing.id, ...values]);
        } else {
          [row] = await tx.query(
            `insert into ika_referral_partners (id, user_id, name, phone, email, country_code, city, address, activity_type, documents, payout_method, payout_details, rules_version, rules_accepted_at)
             values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13, now()) returning *`, [newId("rpa"), userId, ...values]);
        }
        await event(tx, row.id, "PARTNER", row.id, "APPLIED", userId, `Règlement v${s.rulesVersion} accepté`);
        return partnerView(row);
      });
    },

    /** Espace personnel (§14.7). Sans inscription : état du programme seulement. */
    async me(userId) {
      const [p] = await db.query("select * from ika_referral_partners where user_id = $1", [userId]);
      if (!p) return { partner: null, open: await programOpen() };
      return { ...(await dashboard(p)), open: await partnerOpen(userId) };
    },

    /**
     * Lien ou code utilisé à l'inscription : attribution automatique, au mieux (n'empêche jamais une inscription).
     * Aucun effet si le code est inconnu, l'apporteur non validé, le programme fermé, ou si l'apporteur s'inscrit lui-même.
     */
    async attachSignup(newUserId, code, origin = "LINK") {
      const c = str(code, 12).toUpperCase();
      if (!isCode(c)) return null;
      const [p] = await db.query("select * from ika_referral_partners where code = $1 and status = 'APPROVED'", [c]);
      if (!p || p.user_id === newUserId || !(await partnerOpen(p.user_id))) return null;
      return db.transaction(async (tx) => attributionView(await claim(tx, p, { key: `user:${newUserId}`, userId: newUserId, origin: origin === "CODE" ? "CODE" : "LINK" })));
    },

    /** Prospect déclaré par l'apporteur (nom + téléphone). Un numéro déjà inscrit est rattaché au compte, pour une priorité unique. */
    async declareProspect(userId, { name, phone, prospectType = null } = {}) {
      const p = await myPartner(userId);
      const tel = normalizePhone(str(phone, 30));
      if (!tel) throw badRequest("Numéro de téléphone du prospect invalide.");
      if (prospectType !== null && !PROSPECT_TYPES.includes(prospectType)) throw badRequest("Type de prospect inconnu.");
      if (tel === p.phone) throw badRequest("Vous ne pouvez pas vous déclarer vous-même.");
      const [known] = await db.query("select user_id from ika_profiles where phone = $1 limit 1", [tel]);
      if (known?.user_id === userId) throw badRequest("Vous ne pouvez pas vous déclarer vous-même.");
      return db.transaction(async (tx) => attributionView(await claim(tx, p, {
        key: known ? `user:${known.user_id}` : `phone:${tel}`, userId: known?.user_id ?? null, label: str(name, 120) || tel, type: prospectType, origin: "DECLARED",
      })));
    },

    /** Déclaration d'une activité réalisée : montant copié du barème actif ; validation par l'équipe uniquement. */
    async declareCommission(userId, attributionId, { activityCode, listingId = null, evidence } = {}) {
      const p = await myPartner(userId);
      const why = str(evidence, 2000);
      if (why.length < 5) throw badRequest("Décrivez la preuve de l'activité (contrat, référence, contact vérifiable…).");
      return db.transaction(async (tx) => {
        const [a] = await tx.query("select * from ika_referral_attributions where id = $1 and partner_id = $2 for update", [str(attributionId, 80), p.id]);
        if (!a) throw notFound("Attribution introuvable.");
        if (a.status !== "ACTIVE") throw conflict("Ce prospect ne vous est pas attribué.");
        if (new Date(a.expires_at) <= new Date()) throw conflict("L'attribution de ce prospect a expiré.");
        const [act] = await tx.query("select * from ika_referral_activities where code = $1 and active", [str(activityCode, 40).toUpperCase()]);
        if (!act) throw badRequest("Activité inconnue ou non rémunérée actuellement.");
        const lid = listingId ? str(listingId, 80) : null;
        if (lid && !(await tx.query("select 1 from ika_listings where id = $1", [lid])).length) throw notFound("Annonce introuvable.");
        const dup = await tx.query("select 1 from ika_referral_commissions where attribution_id = $1 and activity_code = $2", [a.id, act.code]);
        if (dup.length) throw conflict("Cette activité est déjà déclarée pour ce prospect.");
        const id = newId("rco");
        const [c] = await tx.query(
          `insert into ika_referral_commissions (id, attribution_id, partner_id, activity_code, listing_id, evidence, amount, currency)
           values ($1,$2,$3,$4,$5,$6,$7,$8) returning *`, [id, a.id, p.id, act.code, lid, why, act.amount, act.currency]);
        if (!a.prospect_type) await tx.query("update ika_referral_attributions set prospect_type = $2, updated_at = now() where id = $1", [a.id, act.prospect_type]);
        await event(tx, p.id, "COMMISSION", id, "DECLARED", userId, `${act.label} — ${num(act.amount)} ${act.currency}`);
        return commissionView({ ...c, activity_label: act.label });
      });
    },

    /** Contestation d'une attribution perdue ou d'une commission refusée ou bloquée. */
    async dispute(userId, { attributionId = null, commissionId = null, reason } = {}) {
      const [p] = await db.query("select * from ika_referral_partners where user_id = $1 and status = 'APPROVED'", [userId]);
      if (!p) throw forbidden("Votre inscription d'apporteur n'est pas validée.");
      const why = str(reason, 2000);
      if (why.length < 10) throw badRequest("Expliquez le motif de la contestation (10 caractères au moins).");
      if (Boolean(attributionId) === Boolean(commissionId)) throw badRequest("Contestez une attribution OU une commission.");
      if (attributionId) {
        const [a] = await db.query("select status from ika_referral_attributions where id = $1 and partner_id = $2", [str(attributionId, 80), p.id]);
        if (!a) throw notFound("Attribution introuvable.");
        if (a.status !== "REJECTED") throw conflict("Seule une attribution perdue peut être contestée.");
      } else {
        const [c] = await db.query("select status from ika_referral_commissions where id = $1 and partner_id = $2", [str(commissionId, 80), p.id]);
        if (!c) throw notFound("Commission introuvable.");
        if (!["REJECTED", "BLOCKED"].includes(c.status)) throw conflict("Seule une commission refusée ou bloquée peut être contestée.");
      }
      const open = await db.query("select 1 from ika_referral_disputes where status = 'OPEN' and coalesce(attribution_id, commission_id) = $1", [str(attributionId || commissionId, 80)]);
      if (open.length) throw conflict("Une contestation est déjà en cours.");
      const id = newId("rdi");
      try {
        await db.transaction(async (tx) => {
          await tx.query("insert into ika_referral_disputes (id, partner_id, attribution_id, commission_id, reason) values ($1,$2,$3,$4,$5)",
            [id, p.id, attributionId ? str(attributionId, 80) : null, commissionId ? str(commissionId, 80) : null, why]);
          await event(tx, p.id, "DISPUTE", id, "OPENED", userId, why.slice(0, 200));
        });
      } catch (e) {
        if (e?.code === "23505") throw conflict("Une contestation est déjà en cours.");
        throw e;
      }
      return { id, status: "OPEN" };
    },

    // ---------- Owner Center ----------
    async adminOverview(actorId) {
      await accounts.requirePermission(actorId, "economie.partenaires");
      const [s, open, partners, acts, comms, disputes] = await Promise.all([
        settings(), programOpen(),
        db.query("select * from ika_referral_partners order by (status = 'PENDING') desc, created_at desc limit 200"),
        db.query("select * from ika_referral_activities order by code"),
        db.query(`select c.*, a.label as activity_label, r.name as partner_name, t.prospect_label from ika_referral_commissions c
                    join ika_referral_activities a on a.code = c.activity_code join ika_referral_partners r on r.id = c.partner_id
                    join ika_referral_attributions t on t.id = c.attribution_id order by (c.status = 'PENDING') desc, c.created_at desc limit 200`),
        db.query(`select d.*, r.name as partner_name from ika_referral_disputes d join ika_referral_partners r on r.id = d.partner_id
                    order by (d.status = 'OPEN') desc, d.created_at desc limit 100`),
      ]);
      return {
        open, settings: s,
        partners: partners.map(partnerView),
        activities: acts.map((a) => ({ code: a.code, label: a.label, prospectType: a.prospect_type, amount: num(a.amount), currency: a.currency, active: a.active })),
        commissions: comms.map(commissionView),
        disputes: disputes.map((d) => ({ id: d.id, partnerName: d.partner_name, attributionId: d.attribution_id, commissionId: d.commission_id, reason: d.reason, status: d.status, decisionNote: d.decision_note, createdAt: iso(d.created_at) })),
      };
    },
    async saveSettings(actorId, { attributionDays, rulesText } = {}) {
      await accounts.requirePermission(actorId, "economie.partenaires");
      const cur = await settings();
      const days = Number(attributionDays ?? cur.attributionDays);
      if (!Number.isInteger(days) || days < 1 || days > 730) throw badRequest("Durée de validité : de 1 à 730 jours.");
      const text = rulesText === undefined ? cur.rulesText : str(rulesText, 5000);
      if (text.length < 20) throw badRequest("Règlement trop court.");
      const next = { attributionDays: days, rulesText: text, rulesVersion: text !== cur.rulesText ? cur.rulesVersion + 1 : cur.rulesVersion };
      await superadminSettings.set(actorId, REFERRAL_KEY, next);
      await audit(actorId, "REFERRAL_SETTINGS", REFERRAL_KEY, { before: cur, after: next });
      return next;
    },
    async saveActivity(actorId, code, { amount, active, confirm = false } = {}) {
      await accounts.requirePermission(actorId, "economie.tarifs");
      const [a] = await db.query("select * from ika_referral_activities where code = $1", [str(code, 40).toUpperCase()]);
      if (!a) throw notFound("Activité inconnue.");
      const amt = amount === undefined ? num(a.amount) : Number(amount);
      if (!Number.isSafeInteger(amt) || amt < 0) throw badRequest("Montant entier positif obligatoire.");
      const on = active === undefined ? a.active : active === true;
      if (on && !a.active && confirm !== true) throw badRequest("Confirmez l'activation de cette rémunération.");
      if (on && amt === 0) throw badRequest("Une rémunération active doit avoir un montant.");
      const [row] = await db.query("update ika_referral_activities set amount = $2, active = $3, updated_by = $4, updated_at = now() where code = $1 returning *", [a.code, amt, on, actorId]);
      await audit(actorId, "REFERRAL_ACTIVITY", a.code, { before: { amount: num(a.amount), active: a.active }, after: { amount: amt, active: on } });
      return { code: row.code, label: row.label, amount: num(row.amount), currency: row.currency, active: row.active };
    },
    async decidePartner(actorId, partnerId, { action, note = "" } = {}) {
      await accounts.requirePermission(actorId, "economie.partenaires");
      const to = { APPROVE: "APPROVED", REJECT: "REJECTED", SUSPEND: "SUSPENDED", REINSTATE: "APPROVED" }[action];
      if (!to) throw badRequest("Action inconnue.");
      const why = str(note, 500);
      if (["REJECT", "SUSPEND"].includes(action) && why.length < 5) throw badRequest("Indiquez le motif.");
      const allowed = { APPROVE: ["PENDING"], REJECT: ["PENDING"], SUSPEND: ["APPROVED"], REINSTATE: ["SUSPENDED"] }[action];
      const row = await db.transaction(async (tx) => {
        const [p] = await tx.query("select * from ika_referral_partners where id = $1 for update", [str(partnerId, 80)]);
        if (!p) throw notFound("Inscription introuvable.");
        if (!allowed.includes(p.status)) throw conflict("Action impossible dans l'état actuel de l'inscription.");
        let code = p.code;
        for (let i = 0; !code && i < 10; i += 1) {
          const candidate = makeCode();
          if (!(await tx.query("select 1 from ika_referral_partners where code = $1", [candidate])).length) code = candidate;
        }
        const [r] = await tx.query(
          "update ika_referral_partners set status = $2, code = $3, reviewed_by = $4, reviewed_at = now(), review_note = $5, updated_at = now() where id = $1 returning *",
          [p.id, to, to === "APPROVED" ? code : p.code, actorId, why]);
        await event(tx, p.id, "PARTNER", p.id, action, actorId, why);
        return r;
      });
      await audit(actorId, "REFERRAL_PARTNER", row.id, { action, note: why });
      const msg = { APPROVE: ["Inscription d'apporteur validée", `Votre code : ${row.code}.`], REJECT: ["Inscription d'apporteur refusée", why],
        SUSPEND: ["Compte d'apporteur suspendu", why], REINSTATE: ["Compte d'apporteur rétabli", "Vous pouvez de nouveau apporter des prospects."] }[action];
      await tell(row.user_id, ...msg);
      return partnerView(row);
    },
    async decideCommission(actorId, commissionId, { to, note = "" } = {}) {
      await accounts.requirePermission(actorId, "economie.commissions");
      if (!Object.keys(COMMISSION_TRANSITIONS).includes(to)) throw badRequest("Statut inconnu.");
      const why = str(note, 500);
      if (["BLOCKED", "REJECTED"].includes(to) && why.length < 5) throw badRequest("Indiquez le motif.");
      const row = await db.transaction(async (tx) => {
        const [c] = await tx.query("select * from ika_referral_commissions where id = $1 for update", [str(commissionId, 80)]);
        if (!c) throw notFound("Commission introuvable.");
        if (!canMoveCommission(c.status, to)) throw conflict("Changement de statut refusé.");
        const [r] = await tx.query("update ika_referral_commissions set status = $2, decided_by = $3, decided_at = now(), decision_note = $4, updated_at = now() where id = $1 returning *", [c.id, to, actorId, why]);
        await event(tx, c.partner_id, "COMMISSION", c.id, to, actorId, why);
        return r;
      });
      await audit(actorId, "REFERRAL_COMMISSION", row.id, { to, note: why });
      const [p] = await db.query("select user_id from ika_referral_partners where id = $1", [row.partner_id]);
      await tell(p.user_id, { VALIDATED: "Commission validée", BLOCKED: "Commission bloquée", REJECTED: "Commission refusée", PENDING: "Commission remise à l'étude" }[to], why || "Consultez votre espace apporteur.");
      return commissionView(row);
    },
    async decideDispute(actorId, disputeId, { accept, note = "" } = {}) {
      await accounts.requirePermission(actorId, "economie.commissions");
      const why = str(note, 500);
      if (why.length < 5) throw badRequest("Indiquez la décision motivée.");
      return db.transaction(async (tx) => {
        const [d] = await tx.query("select * from ika_referral_disputes where id = $1 for update", [str(disputeId, 80)]);
        if (!d) throw notFound("Contestation introuvable.");
        if (d.status !== "OPEN") throw conflict("Contestation déjà tranchée.");
        if (accept === true && d.attribution_id) {
          // La priorité est rendue au contestataire ; les attributions concurrentes en cours sont retirées, leurs commissions en attente bloquées.
          const [a] = await tx.query("select * from ika_referral_attributions where id = $1 for update", [d.attribution_id]);
          const others = await tx.query("select id, partner_id from ika_referral_attributions where prospect_key = $1 and status = 'ACTIVE' and id <> $2 for update", [a.prospect_key, a.id]);
          for (const o of others) {
            await tx.query("update ika_referral_attributions set status = 'REJECTED', priority_note = $2, updated_at = now() where id = $1", [o.id, `Contestation acceptée au profit d'un autre apporteur : ${why}`]);
            await tx.query("update ika_referral_commissions set status = 'BLOCKED', decision_note = 'Attribution retirée après contestation', decided_by = $2, decided_at = now(), updated_at = now() where attribution_id = $1 and status = 'PENDING'", [o.id, actorId]);
            await event(tx, o.partner_id, "ATTRIBUTION", o.id, "WITHDRAWN", actorId, why);
          }
          const { attributionDays } = await settings();
          await tx.query("update ika_referral_attributions set status = 'ACTIVE', priority_note = $2, expires_at = greatest(expires_at, now() + ($3 || ' days')::interval), updated_at = now() where id = $1",
            [a.id, `Contestation acceptée : ${why}`, String(attributionDays)]);
          await event(tx, a.partner_id, "ATTRIBUTION", a.id, "RESTORED", actorId, why);
        }
        if (accept === true && d.commission_id) {
          const [c] = await tx.query("select status, partner_id from ika_referral_commissions where id = $1 for update", [d.commission_id]);
          if (canMoveCommission(c.status, "PENDING")) {
            await tx.query("update ika_referral_commissions set status = 'PENDING', decision_note = $2, decided_by = $3, decided_at = now(), updated_at = now() where id = $1", [d.commission_id, `Remise à l'étude : ${why}`, actorId]);
            await event(tx, c.partner_id, "COMMISSION", d.commission_id, "PENDING", actorId, why);
          }
        }
        await tx.query("update ika_referral_disputes set status = $2, decided_by = $3, decided_at = now(), decision_note = $4 where id = $1", [d.id, accept === true ? "ACCEPTED" : "REJECTED", actorId, why]);
        await event(tx, d.partner_id, "DISPUTE", d.id, accept === true ? "ACCEPTED" : "REJECTED", actorId, why);
        return { id: d.id, status: accept === true ? "ACCEPTED" : "REJECTED" };
      });
    },
  };
}
