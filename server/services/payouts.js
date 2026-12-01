// Retraits des apporteurs (TASK-014, cahier d'ordonnance §20.1 ; migrations 109 et 110).
// Étape 1 : DEMANDE et CONTRÔLE DU SOLDE. Étape 2 : vérification du moyen de paiement, validation (seconde validation du Superadmin au-dessus du
// seuil), rejet, EXÉCUTION MANUELLE (l'équipe paie hors plateforme, puis saisit la référence de transaction), écriture PAYOUT liée au journal,
// frais du fournisseur écrits à part, régularisation en cas d'échec constaté. Étape 4 : intégration PayDunya PUSH, Orange Money Mali uniquement, derrière `payout_provider`.
// Décisions du propriétaire (01/12/2026) : apporteurs seuls ; Orange Money, Wave, Moov Money sur un numéro au nom de l'apporteur, vérifié par
// l'équipe avant le premier retrait ; changement de numéro = retour en vérification ; seuils par devise réglables par le Superadmin ;
// validation simple avec confirmation, seconde validation du Superadmin au-dessus du seuil ; référence de transaction obligatoire ;
// frais absorbés par la plateforme avec une écriture « frais fournisseur » séparée ; mode manuel et mode API chacun derrière son interrupteur.
// Fermé par défaut : sans le réglage « payouts » à { enabled: true }, aucun moyen de paiement ni aucune demande ne s'enregistre ; sans « payout_manual »
// à { enabled: true } EN PLUS, aucun versement ne s'exécute. Une annulation par l'apporteur et un rejet par l'équipe restent possibles interrupteur coupé
// (ils libèrent le solde, ils n'engagent rien).
// Solde : disponible du journal (PARTNER_COMMISSION + PAYOUT du bénéficiaire, par devise, essai et réel séparés) moins les demandes ouvertes.
// Verrous : toute opération verrouille d'abord l'apporteur, puis la demande (même ordre partout, pas d'interblocage). Le journal reste en ajout seul :
// l'écriture PAYOUT (négative) n'existe qu'à l'exécution confirmée, une seule par demande (index unique) ; un échec constaté après versement se
// corrige par une écriture PAYOUT positive liée (reverses_id), jamais par une modification.
import { newId } from "../lib/security.js";
import { badRequest, conflict, forbidden, notFound } from "../lib/errors.js";
import { normalizePhone } from "../lib/rules.js";
import {
  SWITCH_KEY, MANUAL_KEY, LIMITS_KEY, OPERATORS, OPEN_STATUSES, STATUSES, CURRENCY, NOTE_MAX,
  switchOpen, manualOpen, validLimit, normalizeLimits, checkRequest, checkMethod, methodChanged,
  canTransition, needsSecondApproval, checkVerification, checkReason, checkReference, checkFee, checkExecutionBalance,
} from "../lib/payout-rules.js";

const HISTORY_MAX = 50;
const LIST_MAX = 200;
const EVENTS_MAX = 200;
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
  secondRequired: r.second_required === true, paymentReference: r.payment_reference ?? null, decisionNote: r.decision_note ?? "",
  paidAt: iso(r.paid_at), createdAt: iso(r.created_at), closedAt: iso(r.closed_at), providerStatus: r.provider_status ?? null,
});
/** Vue de l'équipe : en plus, qui a validé, qui a payé, les frais. Jamais montrée à l'apporteur. */
const staffRequestView = (r) => ({
  ...requestView(r),
  approvedBy: r.approved_by ?? null, approvedAt: iso(r.approved_at), secondApprovedBy: r.second_approved_by ?? null, secondApprovedAt: iso(r.second_approved_at),
  fee: safe(r.fee ?? 0), paidBy: r.paid_by ?? null, failedBy: r.failed_by ?? null, failedAt: iso(r.failed_at),
  providerName: r.provider_name ?? null, providerStatus: r.provider_status ?? null, providerCheckable: Boolean(r.provider_invoice_token),
  providerTransactionId: r.provider_transaction_id ?? null, providerReference: r.provider_reference ?? null,
  providerFee: safe(r.provider_fee ?? 0), providerStartedAt: iso(r.provider_started_at), providerCheckedAt: iso(r.provider_checked_at), providerLastError: r.provider_last_error ?? "",
});

export function createPayouts({ db, accounts, provider: providerClient = null }) {
  async function setting(q, key) {
    const [row] = await q.query("select value from ika_superadmin_settings where key = $1", [key]);
    return row?.value ?? null;
  }
  const isOpen = async (q = db) => switchOpen(await setting(q, SWITCH_KEY));
  const manualIsOpen = async (q = db) => manualOpen(await setting(q, SWITCH_KEY), await setting(q, MANUAL_KEY));
  const providerIsOpen = async (q = db) => switchOpen(await setting(q, "payout_provider"));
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

  /** Étape 2 : verrouille l'apporteur PUIS la demande (même ordre que `request` et `cancel`), et rend les deux lignes à jour. */
  async function lockPair(tx, requestId) {
    const id = str(requestId, 80);
    const [head] = await tx.query("select partner_id from ika_payout_requests where id = $1", [id]);
    if (!head) throw notFound("Demande de retrait introuvable.");
    const [partner] = await tx.query("select id, full_name, status, user_id from ika_referral_partners where id = $1 for update", [head.partner_id]);
    const [r] = await tx.query("select * from ika_payout_requests where id = $1 for update", [id]);
    if (!r) throw notFound("Demande de retrait introuvable.");
    return { partner: partner ?? null, r };
  }
  const requireStaffNotOwner = (actorId, partner, r) => {
    if (r.user_id === actorId || partner?.user_id === actorId) throw forbidden("Vous ne pouvez pas traiter votre propre demande de retrait.");
  };
  /** Le moyen de paiement doit être vérifié ET identique à la copie gardée par la demande. */
  async function requireUsableMethod(tx, r) {
    const [m] = await tx.query("select * from ika_payout_methods where partner_id = $1", [r.partner_id]);
    if (!m || m.status !== "VERIFIED") throw conflict("Le moyen de paiement de l'apporteur n'est pas vérifié.");
    if (m.id !== r.method_id || m.operator !== r.operator || m.phone !== r.phone || m.holder_name !== r.holder_name) {
      throw conflict("Le moyen de paiement a changé depuis la demande : refaire examiner le nouveau moyen.");
    }
  }
  const requireTransition = (r, to) => {
    if (!canTransition(r.status, to)) throw conflict(`Cette demande est « ${r.status} » : passage à « ${to} » impossible.`);
  };
  const needConfirm = (body) => { if (body?.confirm !== true) throw badRequest("Confirmation requise."); };

  /** N'écrit PAYOUT qu'après un Check Status serveur PayDunya en SUCCESS et contrôle montant/devise/bénéficiaire. */
  async function applyProviderStatus(actorId, requestId, result) {
    const status = result.status;
    return db.transaction(async (tx) => {
      const { partner, r } = await lockPair(tx, requestId);
      if (!partner) throw conflict("Apporteur introuvable : rapprochement fournisseur impossible.");
      if (r.provider_name !== "paydunya" || !r.provider_invoice_token) throw conflict("Aucun déboursement PayDunya initialisé pour cette demande.");
      if (r.status === "PAID") {
        if (status === "SUCCESS") return staffRequestView(r); // callback/rejeu : aucun doublon
        throw conflict("Statut PayDunya contradictoire après un versement déjà inscrit : rapprochement manuel requis.");
      }
      if (r.status === "FAILED") {
        if (status === "FAILED") return staffRequestView(r);
        throw conflict("Statut PayDunya contradictoire après clôture en échec : rapprochement manuel requis.");
      }
      if (r.status !== "APPROVED") throw conflict("La demande n'est plus validée : rapprochement refusé.");
      if (partner.status !== "ACTIVE") throw conflict("L'inscription de cet apporteur n'est pas active.");
      requireStaffNotOwner(actorId, partner, r);

      const txId = result.transactionId || r.provider_transaction_id || null;
      const providerRef = result.providerReference || r.provider_reference || null;
      if (status === "SUCCESS") {
        if (r.test || r.currency !== "XOF" || r.operator !== "ORANGE_MONEY" || !/^\+223[0-9]{8}$/.test(r.phone)) {
          throw conflict("Cette demande ne correspond pas au périmètre PayDunya autorisé.");
        }
        const amountText = String(result.amount ?? "").trim();
        if (!/^[0-9]+(?:\\.0+)?$/.test(amountText) || Number(amountText) !== safe(r.amount)) {
          throw conflict("Le montant confirmé par PayDunya ne correspond pas à la demande : rapprochement manuel requis.");
        }
        if (r.second_required === true && !r.second_approved_by) throw conflict("La seconde validation du Superadmin est requise.");
        await requireUsableMethod(tx, r);
        const referenceCheck = [providerRef, txId, r.provider_invoice_token].filter(Boolean).map(checkReference).find((candidate) => candidate.ok);
        if (!referenceCheck) throw conflict("Référence PayDunya absente ou invalide : rapprochement manuel requis.");
        const fee = checkFee(result.fee);
        if (!fee.ok) throw conflict(fee.reason);
        const [journal] = await tx.query(
          `select coalesce(sum(amount), 0)::text as s from ika_financial_entries
            where beneficiary = $1 and currency = $2 and entry_type in ('PARTNER_COMMISSION', 'PAYOUT') and (coalesce(provider, '') = 'fake') = false`,
          [r.partner_id, r.currency]);
        const [others] = await tx.query(
          `select coalesce(sum(amount), 0)::text as s from ika_payout_requests
            where partner_id = $1 and currency = $2 and test = false and status = any($3::text[]) and id <> $4`,
          [r.partner_id, r.currency, OPEN_STATUSES, r.id]);
        const balance = checkExecutionBalance({ amount: safe(r.amount), available: safe(journal.s), reservedOthers: safe(others.s) });
        if (!balance.ok) throw conflict(balance.reason);
        let row;
        try {
          [row] = await tx.query(
            `update ika_payout_requests set status = 'PAID', payment_reference = $2, fee = $3, provider_fee = $3,
                    provider_status = 'SUCCESS', provider_transaction_id = $4, provider_reference = $5,
                    paid_by = $6, paid_at = now(), closed_at = now(), provider_checked_at = now(), provider_last_error = '',
                    updated_at = now() where id = $1 returning *`,
            [r.id, referenceCheck.reference, fee.fee, txId, providerRef, actorId]);
        } catch (error) {
          if (error?.code === "23505") throw conflict("Cette référence PayDunya est déjà utilisée pour un autre retrait.");
          throw error;
        }
        const [payout] = await tx.query(
          `insert into ika_financial_entries (entry_type, amount, currency, origin, beneficiary, provider, provider_ref, author, justification,
                                              occurred_at, payout_request_id, payout_seq)
           values ('PAYOUT', $1, $2, 'PAYOUT', $3, 'paydunya', $4, $5, $6, now(), $7, 1) returning id`,
          [-safe(r.amount), r.currency, r.partner_id, referenceCheck.reference, actorId, "Déboursement PayDunya confirmé par Check Status", r.id]);
        let feeEntryId = null;
        if (fee.fee > 0) {
          const [feeRow] = await tx.query(
            `insert into ika_financial_entries (entry_type, amount, currency, origin, beneficiary, provider, provider_ref, author, justification,
                                                occurred_at, payout_request_id, payout_seq)
             values ('PROVIDER_FEE', $1, $2, 'PAYOUT', 'IKA', 'paydunya', $3, $4, $5, now(), $6, 3) returning id`,
            [-fee.fee, r.currency, referenceCheck.reference, actorId, "Frais PayDunya absorbés par la plateforme", r.id]);
          feeEntryId = String(feeRow.id);
        }
        await event(tx, { partnerId: r.partner_id, requestId: r.id, kind: "PROVIDER_PAID", from: "APPROVED", to: "PAID", actorId,
          data: { provider: "paydunya", providerStatus: status, transactionId: txId, providerReference: providerRef,
            reference: referenceCheck.reference, fee: fee.fee, journalEntryId: String(payout.id), feeEntryId } });
        return { ...staffRequestView(row), journalEntryId: String(payout.id), feeEntryId, providerStatus: status };
      }

      if (status === "FAILED") {
        const [row] = await tx.query(
          `update ika_payout_requests set status = 'FAILED', provider_status = 'FAILED', provider_transaction_id = $2,
                  provider_reference = $3, failed_by = $4, failed_at = now(), decision_note = 'Échec confirmé par PayDunya',
                  closed_at = now(), provider_checked_at = now(), provider_last_error = '', updated_at = now()
            where id = $1 returning *`, [r.id, txId, providerRef, actorId]);
        await event(tx, { partnerId: r.partner_id, requestId: r.id, kind: "PROVIDER_FAILED", from: "APPROVED", to: "FAILED", actorId,
          note: "Échec confirmé par l'API de statut PayDunya", data: { provider: "paydunya", transactionId: txId } });
        return staffRequestView(row);
      }

      const [row] = await tx.query(
        `update ika_payout_requests set provider_status = $2, provider_transaction_id = coalesce($3, provider_transaction_id),
                provider_reference = coalesce($4, provider_reference), provider_checked_at = now(), provider_last_error = '',
                updated_at = now() where id = $1 returning *`,
        [r.id, status, txId, providerRef]);
      await event(tx, { partnerId: r.partner_id, requestId: r.id, kind: "PROVIDER_STATUS", from: r.status, to: r.status, actorId,
        data: { provider: "paydunya", providerStatus: status, transactionId: txId } });
      return { ...staffRequestView(row), providerStatus: status };
    });
  }

  async function refreshProviderStatus(actorId, requestId, { internal = false } = {}) {
    if (!internal) {
      await accounts.requirePermission(actorId, "economie.retraits");
      if (!providerClient?.configured) throw forbidden("PayDunya n'est pas configuré : aucune requête envoyée.");
    }
    const [r] = await db.query("select id, provider_invoice_token, provider_name from ika_payout_requests where id = $1", [str(requestId, 80)]);
    if (!r || r.provider_name !== "paydunya" || !r.provider_invoice_token) throw notFound("Jeton PayDunya introuvable pour cette demande.");
    const result = await providerClient.checkStatus({ token: r.provider_invoice_token });
    return applyProviderStatus(actorId, r.id, result);
  }

  return {
    SWITCH_KEY, MANUAL_KEY, LIMITS_KEY,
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
        requests: rows.map((r) => ({ ...staffRequestView(r), partner: { id: r.partner_id, name: r.full_name ?? null }, methodStatus: r.method_status ?? null })),
        limit: LIST_MAX,
      };
    },

    /** Interrupteurs et seuils, pour l'équipe (permission « economie.retraits »). `manual` : réglage brut (il ne vaut que si `enabled` l'est aussi). */
    async settings(actorId) {
      await accounts.requirePermission(actorId, "economie.retraits");
      const manual = (await setting(db, MANUAL_KEY))?.enabled === true;
      return { enabled: await isOpen(), limits: await limitsOf(), manual, provider: await providerIsOpen(), providerConfigured: providerClient?.configured === true };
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

    /** Étape 2 : ouvre ou coupe l'exécution MANUELLE des retraits. Superadmin seul, confirmation, journal d'audit. Ne vaut que si les retraits sont ouverts. */
    async setManualEnabled(actorId, value, { confirm = false } = {}) {
      await accounts.requirePermission(actorId, "economie.modules");
      if (typeof value !== "boolean") throw badRequest("Valeur attendue : vrai ou faux.");
      if (confirm !== true) throw badRequest("Confirmation requise.");
      return db.transaction(async (tx) => {
        await tx.query(
          `insert into ika_superadmin_settings (key, value, updated_by) values ($1, $2, $3)
           on conflict (key) do update set value = excluded.value, updated_at = now(), updated_by = excluded.updated_by`,
          [MANUAL_KEY, JSON.stringify({ enabled: value }), actorId]);
        await accounts.audit(actorId, value ? "PAYOUT_MANUAL_ENABLED" : "PAYOUT_MANUAL_DISABLED", null, `Exécution manuelle des retraits ${value ? "ouverte" : "coupée"}`, tx);
        return { manual: value };
      });
    },

    /** Étape 4 : interrupteur PayDunya. Superadmin seul ; refus d'ouverture sans clés, URL et callback HTTPS valides. */
    async setProviderEnabled(actorId, value, { confirm = false } = {}) {
      await accounts.requirePermission(actorId, "economie.modules");
      if (typeof value !== "boolean") throw badRequest("Valeur attendue : vrai ou faux.");
      if (confirm !== true) throw badRequest("Confirmation requise.");
      if (value && providerClient?.configured !== true) throw conflict("PayDunya n'est pas configuré en mode production. L'interrupteur reste fermé.");
      return db.transaction(async (tx) => {
        await tx.query(
          `insert into ika_superadmin_settings (key, value, updated_by) values ('payout_provider', $1, $2)
           on conflict (key) do update set value = excluded.value, updated_at = now(), updated_by = excluded.updated_by`,
          [JSON.stringify({ enabled: value }), actorId]);
        await accounts.audit(actorId, value ? "PAYOUT_PROVIDER_ENABLED" : "PAYOUT_PROVIDER_DISABLED", null,
          `API PayDunya des retraits ${value ? "ouverte" : "coupée"}`, tx);
        return { provider: value };
      });
    },

    /** Exécution PayDunya : une seule initiation par demande ; toute ambiguïté devient UNKNOWN et impose une vérification, jamais un retry aveugle. */
    async executeProvider(actorId, requestId, body = {}) {
      await accounts.requirePermission(actorId, "economie.retraits");
      needConfirm(body);
      if (providerClient?.configured !== true) throw forbidden("PayDunya n'est pas configuré : aucune requête envoyée.");
      const prepared = await db.transaction(async (tx) => {
        if (!(await isOpen(tx)) || !(await providerIsOpen(tx))) throw forbidden("Les retraits via API PayDunya ne sont pas ouverts.");
        const { partner, r } = await lockPair(tx, requestId);
        if (!partner || partner.status !== "ACTIVE") throw conflict("Apporteur absent ou inactif.");
        requireStaffNotOwner(actorId, partner, r);
        if (r.status !== "APPROVED") throw conflict("Seule une demande validée peut être envoyée à PayDunya.");
        if (r.test || r.currency !== "XOF" || r.operator !== "ORANGE_MONEY" || !/^\+223[0-9]{8}$/.test(r.phone)) {
          throw conflict("PayDunya automatique est réservé au solde réel XOF et à Orange Money Mali (+223).");
        }
        if (r.second_required === true && !r.second_approved_by) throw conflict("La seconde validation du Superadmin est requise.");
        await requireUsableMethod(tx, r);
        if (r.provider_name || r.provider_invoice_token || r.provider_started_at) throw conflict("Une tentative PayDunya existe déjà : vérifiez son statut, ne relancez pas le paiement.");
        const [row] = await tx.query(
          `update ika_payout_requests set provider_name = 'paydunya', provider_status = 'UNKNOWN', provider_started_at = now(),
                  provider_last_error = '', updated_at = now() where id = $1 returning *`, [r.id]);
        await event(tx, { partnerId: r.partner_id, requestId: r.id, kind: "PROVIDER_STARTED", from: "APPROVED", to: "APPROVED", actorId,
          data: { provider: "paydunya", operator: r.operator, currency: r.currency, amount: safe(r.amount) } });
        return row;
      });

      let invoice;
      try {
        invoice = await providerClient.createInvoice({ phone: prepared.phone, amount: safe(prepared.amount) });
      } catch (error) {
        const message = String(error?.message ?? "Erreur PayDunya").slice(0, 300);
        await db.query("update ika_payout_requests set provider_last_error = $2, provider_status = 'UNKNOWN', updated_at = now() where id = $1", [prepared.id, message]);
        await db.query(
          "insert into ika_payout_events (partner_id, request_id, kind, actor_id, note, data) values ($1,$2,'PROVIDER_UNKNOWN',$3,$4,$5)",
          [prepared.partner_id, prepared.id, actorId, "Résultat de création incertain : aucune relance automatique", JSON.stringify({ provider: "paydunya" })]);
        throw conflict("Réponse PayDunya incertaine. Ne relancez pas le versement ; vérifiez le tableau de bord fournisseur.");
      }
      await db.query(
        "update ika_payout_requests set provider_invoice_token = $2, provider_status = 'CREATED', updated_at = now() where id = $1",
        [prepared.id, invoice.token]);

      let submit;
      try {
        submit = await providerClient.submitInvoice({ token: invoice.token, reference: prepared.reference });
      } catch {
        // La doc PayDunya impose de consulter Check Status après une réponse d'erreur à Submit.
        try {
          const checked = await providerClient.checkStatus({ token: invoice.token });
          if (checked.status === "CREATED") submit = await providerClient.submitInvoice({ token: invoice.token, reference: prepared.reference });
          else return await applyProviderStatus(actorId, prepared.id, checked);
        } catch {
          await db.query("update ika_payout_requests set provider_status = 'UNKNOWN', provider_last_error = 'Soumission incertaine ; statut à rapprocher', updated_at = now() where id = $1", [prepared.id]);
          throw conflict("Soumission PayDunya incertaine. Le jeton est conservé ; utilisez Vérifier le statut avant toute autre action.");
        }
      }
      await db.query(
        `update ika_payout_requests set provider_status = $2, provider_transaction_id = coalesce($3, provider_transaction_id),
                provider_reference = coalesce($4, provider_reference), provider_submitted_at = now(), updated_at = now() where id = $1`,
        [prepared.id, submit.status, submit.transactionId, submit.providerReference]);
      try {
        const checked = await providerClient.checkStatus({ token: invoice.token });
        return await applyProviderStatus(actorId, prepared.id, checked);
      } catch (error) {
        if (error?.statusCode) throw error;
        return { id: prepared.id, status: "APPROVED", providerStatus: submit.status, message: "Déboursement soumis ; statut final à vérifier." };
      }
    },

    /** Vérification manuelle du statut PayDunya : aucun nouvel ordre de paiement n'est créé. */
    async checkProviderStatus(actorId, requestId, body = {}) {
      needConfirm(body);
      return refreshProviderStatus(actorId, requestId);
    },

    /** Callback public : le hash est vérifié dans la route, puis l'API PayDunya est interrogée avec le jeton stocké. */
    async providerCallback(body = {}) {
      const token = String(body.token ?? "").trim();
      if (!token) throw badRequest("Jeton PayDunya manquant.");
      const [r] = await db.query("select id from ika_payout_requests where provider_name = 'paydunya' and provider_invoice_token = $1", [token]);
      if (!r) throw notFound("Notification PayDunya inconnue.");
      return refreshProviderStatus("system:paydunya", r.id, { internal: true });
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

    // -----------------------------------------------------------------------------------------------------------------------------
    // Étape 2 : validation et exécution manuelle. Permission « economie.retraits » revérifiée à chaque appel ; la seconde validation et la
    // régularisation d'un versement déjà écrit sont réservées au Superadmin (« economie.modules », non délégable). Chaque décision exige une
    // confirmation explicite et laisse un événement en ajout seul avec son auteur.

    /** L'équipe examine le moyen de paiement d'un apporteur : VERIFIED ou REJECTED (motif obligatoire). Un moyen déjà examiné ne se rejuge pas. */
    async verifyMethod(actorId, partnerId, body = {}) {
      await accounts.requirePermission(actorId, "economie.retraits");
      const check = checkVerification(body);
      if (!check.ok) throw badRequest(check.reason);
      needConfirm(body);
      return db.transaction(async (tx) => {
        const [p] = await tx.query("select id, user_id from ika_referral_partners where id = $1 for update", [str(partnerId, 80)]);
        if (!p) throw notFound("Apporteur introuvable.");
        if (p.user_id === actorId) throw forbidden("Vous ne pouvez pas vérifier votre propre moyen de paiement.");
        const [m] = await tx.query("select * from ika_payout_methods where partner_id = $1 for update", [p.id]);
        if (!m) throw notFound("Aucun moyen de paiement enregistré pour cet apporteur.");
        if (m.status !== "PENDING") throw conflict("Ce moyen de paiement a déjà été examiné : l'apporteur doit en enregistrer un nouveau pour le faire examiner.");
        const [row] = await tx.query(
          `update ika_payout_methods set status = $2::text, verified_by = $3, verified_at = case when $2::text = 'VERIFIED' then now() else null end,
                  verification_note = $4, updated_at = now() where id = $1 returning *`, [m.id, check.decision, actorId, check.note]);
        await event(tx, { partnerId: p.id, kind: check.decision === "VERIFIED" ? "METHOD_VERIFIED" : "METHOD_REJECTED", from: m.status, to: check.decision,
          actorId, note: check.note, data: { operator: m.operator } });
        return { method: methodView(row) };
      });
    },

    /** Valide une demande (REQUESTED -> APPROVED). Moyen de paiement vérifié et inchangé exigé ; la seconde validation est fixée ici selon le seuil du moment. */
    async approve(actorId, requestId, body = {}) {
      await accounts.requirePermission(actorId, "economie.retraits");
      needConfirm(body);
      const note = str(body.note, NOTE_MAX);
      return db.transaction(async (tx) => {
        if (!(await isOpen(tx))) throw forbidden("Les retraits ne sont pas ouverts.");
        const { partner, r } = await lockPair(tx, requestId);
        if (!partner) throw conflict("Apporteur introuvable : demande non validable.");
        if (partner.status !== "ACTIVE") throw conflict("L'inscription de cet apporteur n'est pas active.");
        requireStaffNotOwner(actorId, partner, r);
        requireTransition(r, "APPROVED");
        await requireUsableMethod(tx, r);
        const limit = (await limitsOf(tx))[r.currency];
        if (!limit) throw conflict("Les retraits ne sont pas configurés pour cette devise.");
        const second = needsSecondApproval(safe(r.amount), limit);
        const [row] = await tx.query(
          `update ika_payout_requests set status = 'APPROVED', approved_by = $2, approved_at = now(), second_required = $3, decision_note = $4,
                  updated_at = now() where id = $1 returning *`, [r.id, actorId, second, note]);
        await event(tx, { partnerId: r.partner_id, requestId: r.id, kind: "APPROVED", from: r.status, to: "APPROVED", actorId, note,
          data: { secondRequired: second, amount: safe(r.amount), currency: r.currency, test: r.test } });
        return staffRequestView(row);
      });
    },

    /** Seconde validation du Superadmin, exigée au-dessus du seuil. Elle ne peut pas venir de la personne qui a donné la première. */
    async secondApprove(actorId, requestId, body = {}) {
      await accounts.requirePermission(actorId, "economie.modules");
      needConfirm(body);
      const note = str(body.note, NOTE_MAX);
      return db.transaction(async (tx) => {
        const { partner, r } = await lockPair(tx, requestId);
        requireStaffNotOwner(actorId, partner, r);
        if (r.status !== "APPROVED") throw conflict("Seule une demande déjà validée peut recevoir la seconde validation.");
        if (r.second_required !== true) throw conflict("Cette demande n'exige pas de seconde validation.");
        if (r.second_approved_by) throw conflict("La seconde validation est déjà donnée.");
        if (r.approved_by === actorId) throw conflict("La seconde validation doit venir d'une autre personne que la première.");
        const [row] = await tx.query(
          "update ika_payout_requests set second_approved_by = $2, second_approved_at = now(), updated_at = now() where id = $1 returning *", [r.id, actorId]);
        await event(tx, { partnerId: r.partner_id, requestId: r.id, kind: "SECOND_APPROVED", from: "APPROVED", to: "APPROVED", actorId, note });
        return staffRequestView(row);
      });
    },

    /** Rejette une demande ouverte (REQUESTED ou APPROVED) avec un motif obligatoire. Possible interrupteur coupé : cela libère le solde. */
    async reject(actorId, requestId, body = {}) {
      await accounts.requirePermission(actorId, "economie.retraits");
      const reason = checkReason(body.reason);
      if (!reason.ok) throw badRequest(reason.reason);
      needConfirm(body);
      return db.transaction(async (tx) => {
        const { r } = await lockPair(tx, requestId);
        if (r.provider_name) throw conflict("Cette demande a été confiée à PayDunya : vérifiez d'abord son statut avant toute décision.");
        requireTransition(r, "REJECTED");
        const [row] = await tx.query(
          "update ika_payout_requests set status = 'REJECTED', closed_at = now(), decision_note = $2, updated_at = now() where id = $1 returning *", [r.id, reason.reason]);
        await event(tx, { partnerId: r.partner_id, requestId: r.id, kind: "REJECTED", from: r.status, to: "REJECTED", actorId, note: reason.reason });
        return staffRequestView(row);
      });
    },

    /**
     * Exécution MANUELLE (APPROVED -> PAID) : l'équipe a payé hors plateforme et saisit la référence de transaction, OBLIGATOIRE. Exige l'interrupteur
     * général ET l'interrupteur du mode manuel, la seconde validation si elle est requise, un moyen de paiement toujours vérifié et un solde qui couvre
     * encore le montant. Écrit, dans la même transaction, le versement (PAYOUT négatif) et, si des frais sont déclarés, l'écriture de frais
     * (PROVIDER_FEE, bénéficiaire IKA). Un rejeu échoue (statut, puis index uniques) : jamais deux versements pour une demande.
     */
    async execute(actorId, requestId, body = {}) {
      await accounts.requirePermission(actorId, "economie.retraits");
      needConfirm(body);
      const ref = checkReference(body.reference);
      if (!ref.ok) throw badRequest(ref.reason);
      const fee = checkFee(body.fee);
      if (!fee.ok) throw badRequest(fee.reason);
      const note = str(body.note, NOTE_MAX);
      return db.transaction(async (tx) => {
        if (!(await manualIsOpen(tx))) throw forbidden("L'exécution manuelle des retraits n'est pas ouverte.");
        const { partner, r } = await lockPair(tx, requestId);
        if (!partner) throw conflict("Apporteur introuvable : versement impossible.");
        if (partner.status !== "ACTIVE") throw conflict("L'inscription de cet apporteur n'est pas active.");
        requireStaffNotOwner(actorId, partner, r);
        if (r.status !== "APPROVED") throw conflict("Seule une demande validée peut être exécutée.");
        if (r.provider_name) throw conflict("Cette demande a déjà été confiée à PayDunya : terminez d'abord le rapprochement fournisseur.");
        requireTransition(r, "PAID");
        if (r.second_required === true && !r.second_approved_by) throw conflict("La seconde validation du Superadmin est requise avant le versement.");
        await requireUsableMethod(tx, r);
        const amount = safe(r.amount);
        const [journal] = await tx.query(
          `select coalesce(sum(amount), 0)::text as s from ika_financial_entries
            where beneficiary = $1 and currency = $2 and entry_type in ('PARTNER_COMMISSION', 'PAYOUT') and (coalesce(provider, '') = 'fake') = $3`,
          [r.partner_id, r.currency, r.test]);
        const [others] = await tx.query(
          `select coalesce(sum(amount), 0)::text as s from ika_payout_requests
            where partner_id = $1 and currency = $2 and test = $3 and status = any($4::text[]) and id <> $5`,
          [r.partner_id, r.currency, r.test, OPEN_STATUSES, r.id]);
        const balance = checkExecutionBalance({ amount, available: safe(journal.s), reservedOthers: safe(others.s) });
        if (!balance.ok) throw conflict(balance.reason);
        let row;
        try {
          [row] = await tx.query(
            `update ika_payout_requests set status = 'PAID', payment_reference = $2, fee = $3, paid_by = $4, paid_at = now(), closed_at = now(),
                    updated_at = now() where id = $1 returning *`, [r.id, ref.reference, fee.fee, actorId]);
        } catch (error) {
          if (error?.code === "23505") throw conflict("Cette référence de transaction est déjà utilisée pour un autre retrait.");
          throw error;
        }
        const provider = r.test ? "fake" : "manual"; // « fake » = essai, jamais présenté comme un versement réel
        const [payout] = await tx.query(
          `insert into ika_financial_entries (entry_type, amount, currency, origin, beneficiary, provider, provider_ref, author, justification,
                                              occurred_at, payout_request_id, payout_seq)
           values ('PAYOUT', $1, $2, 'PAYOUT', $3, $4, $5, $6, $7, now(), $8, 1) returning id`,
          [-amount, r.currency, r.partner_id, provider, ref.reference, actorId, note || null, r.id]);
        let feeEntryId = null;
        if (fee.fee > 0) {
          const [feeRow] = await tx.query(
            `insert into ika_financial_entries (entry_type, amount, currency, origin, beneficiary, provider, provider_ref, author, justification,
                                                occurred_at, payout_request_id, payout_seq)
             values ('PROVIDER_FEE', $1, $2, 'PAYOUT', 'IKA', $3, $4, $5, $6, now(), $7, 3) returning id`,
            [-fee.fee, r.currency, provider, ref.reference, actorId, note || null, r.id]);
          feeEntryId = String(feeRow.id);
        }
        await event(tx, { partnerId: r.partner_id, requestId: r.id, kind: "PAID", from: "APPROVED", to: "PAID", actorId, note,
          data: { reference: ref.reference, fee: fee.fee, journalEntryId: String(payout.id), feeEntryId, test: r.test } });
        return { ...staffRequestView(row), journalEntryId: String(payout.id), feeEntryId };
      });
    },

    /**
     * Échec constaté (APPROVED ou PAID -> FAILED), motif obligatoire. Depuis APPROVED : rien n'a été écrit au journal, le solde est simplement libéré.
     * Depuis PAID : le versement est déjà au journal (ajout seul), donc une écriture PAYOUT POSITIVE liée (reverses_id) rend la somme au solde ;
     * réservé au Superadmin. Les frais du fournisseur déjécrits ne sont pas repris (ils ont été réellement payés).
     */
    async markFailed(actorId, requestId, body = {}) {
      await accounts.requirePermission(actorId, "economie.retraits");
      const reason = checkReason(body.reason);
      if (!reason.ok) throw badRequest(reason.reason);
      needConfirm(body);
      return db.transaction(async (tx) => {
        const { r } = await lockPair(tx, requestId);
        if (r.provider_name === "paydunya" && r.status === "APPROVED" && r.provider_status !== "FAILED") {
          throw conflict("PayDunya n'a pas encore confirmé l'échec : vérifiez le statut avant de libérer le solde.");
        }
        requireTransition(r, "FAILED");
        if (r.status === "PAID") await accounts.requirePermission(actorId, "economie.modules");
        let reversalId = null;
        if (r.status === "PAID") {
          const [payout] = await tx.query(
            "select id, provider, provider_ref from ika_financial_entries where payout_request_id = $1 and payout_seq = 1", [r.id]);
          if (!payout) throw conflict("Écriture du versement introuvable : régularisation impossible.");
          const [rev] = await tx.query(
            `insert into ika_financial_entries (entry_type, amount, currency, origin, beneficiary, provider, provider_ref, author, justification,
                                                reverses_id, occurred_at, payout_request_id, payout_seq)
             values ('PAYOUT', $1, $2, 'PAYOUT', $3, $4, $5, $6, $7, $8, now(), $9, 2) returning id`,
            [safe(r.amount), r.currency, r.partner_id, payout.provider, payout.provider_ref, actorId, reason.reason, payout.id, r.id]);
          reversalId = String(rev.id);
        }
        const [row] = await tx.query(
          `update ika_payout_requests set status = 'FAILED', failed_by = $2, failed_at = now(), decision_note = $3, closed_at = coalesce(closed_at, now()),
                  updated_at = now() where id = $1 returning *`, [r.id, actorId, reason.reason]);
        await event(tx, { partnerId: r.partner_id, requestId: r.id, kind: "FAILED", from: r.status, to: "FAILED", actorId, note: reason.reason,
          data: { reversalEntryId: reversalId, wasPaid: r.status === "PAID" } });
        return { ...staffRequestView(row), reversalEntryId: reversalId };
      });
    },

    /** Historique d'une demande (ajout seul), pour l'équipe : qui a fait quoi, quand. 200 événements au plus. */
    async history(actorId, requestId) {
      await accounts.requirePermission(actorId, "economie.retraits");
      const id = str(requestId, 80);
      const [r] = await db.query("select id from ika_payout_requests where id = $1", [id]);
      if (!r) throw notFound("Demande de retrait introuvable.");
      const rows = await db.query(
        "select id, kind, from_status, to_status, actor_id, note, data, created_at from ika_payout_events where request_id = $1 order by id limit $2", [id, EVENTS_MAX]);
      return {
        events: rows.map((e) => ({ id: String(e.id), kind: e.kind, from: e.from_status, to: e.to_status, actorId: e.actor_id, note: e.note, data: e.data, createdAt: iso(e.created_at) })),
        limit: EVENTS_MAX,
      };
    },
  };
}
