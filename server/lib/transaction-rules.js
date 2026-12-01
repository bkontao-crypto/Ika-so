// TASK-015 — règles métier pures des dossiers de transactions immobilières.
// Aucune base, aucun réseau, aucune écriture financière. La commission reste bloquée par le cadrage juridique malien.
export const TRANSACTION_TYPES = Object.freeze({ RENTAL: "LOCATION", SALE: "VENTE" });

export const TRANSACTION_STATUS = Object.freeze({
  DECLARED: "DECLARED",
  UNDER_REVIEW: "UNDER_REVIEW",
  AWAITING_DOCUMENT: "AWAITING_DOCUMENT",
  VALIDATED: "VALIDATED",
  DISPUTED: "DISPUTED",
  CANCELLED: "CANCELLED",
});

export const COMMISSION_POLICY = Object.freeze({
  status: "PENDING",
  payer: "OWNER_OR_AGENCY",
  beneficiary: "IKA_SO",
  rate: null,
  amount: null,
  due: false,
  payable: false,
});

const CURRENCY = /^[A-Z]{3}$/;
const ID = /^[A-Za-z0-9][A-Za-z0-9_-]{2,79}$/;
const transitions = Object.freeze({
  DECLARED: ["UNDER_REVIEW", "AWAITING_DOCUMENT", "CANCELLED"],
  UNDER_REVIEW: ["AWAITING_DOCUMENT", "VALIDATED", "DISPUTED", "CANCELLED"],
  AWAITING_DOCUMENT: ["UNDER_REVIEW", "DISPUTED", "CANCELLED"],
  VALIDATED: ["DISPUTED", "CANCELLED"],
  DISPUTED: ["UNDER_REVIEW", "CANCELLED"],
  CANCELLED: [],
});

const text = (value) => String(value ?? "").trim();
const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

/** Vérifie un dossier déclaré. Montants en unité entière de la devise, sans flottants. */
export function transactionDraftErrors(input) {
  const v = isRecord(input) ? input : {};
  const errors = [];
  if (!Object.values(TRANSACTION_TYPES).includes(v.type)) errors.push("Type de transaction invalide.");
  if (!ID.test(text(v.listingId))) errors.push("Annonce d'origine obligatoire.");
  if (!ID.test(text(v.ownerId))) errors.push("Identifiant du propriétaire ou vendeur obligatoire.");
  if (!ID.test(text(v.counterpartyId))) errors.push("Identifiant du locataire ou acheteur obligatoire.");
  if (!Number.isSafeInteger(v.declaredAmount) || v.declaredAmount <= 0) errors.push("Montant déclaré invalide : un entier positif est attendu.");
  if (!CURRENCY.test(text(v.currency))) errors.push("Devise invalide.");
  if (v.concludedAt != null && (typeof v.concludedAt !== "string" || !/^\\d{4}-\\d{2}-\\d{2}$/.test(v.concludedAt) || Number.isNaN(Date.parse(v.concludedAt)))) {
    errors.push("Date de conclusion invalide.");
  }
  return errors;
}

/** Une validation humaine exige une déclaration confirmée, une base contractuelle et au moins un justificatif. */
export function validationErrors(input) {
  const v = isRecord(input) ? input : {};
  const errors = [];
  if (v.declaredConfirmed !== true) errors.push("La conclusion doit être explicitement déclarée et confirmée.");
  if (text(v.contractReference).length < 3 || text(v.contractReference).length > 120) errors.push("Référence contractuelle obligatoire (3 à 120 caractères).");
  if (!Array.isArray(v.proofs) || v.proofs.length === 0) errors.push("Au moins un justificatif doit être fourni.");
  if (v.proofs?.some((p) => !isRecord(p) || !ID.test(text(p.id)) || text(p.kind).length < 2)) errors.push("Un justificatif est invalide.");
  return errors;
}

export function canTransitionTransaction(from, to) {
  return Object.hasOwn(transitions, from) && transitions[from].includes(to);
}

/** Contrôle une transition ; la validation ne passe jamais sur une simple déclaration. */
export function checkTransactionTransition({ from, to, evidence }) {
  if (!canTransitionTransaction(from, to)) return { ok: false, reason: "Transition de transaction interdite." };
  if (to === TRANSACTION_STATUS.VALIDATED) {
    const errors = validationErrors(evidence);
    if (errors.length) return { ok: false, reason: errors[0], errors };
  }
  return { ok: true };
}

/** Snapshot figé des décisions actuelles ; aucune dette ou aucun calcul n'est créé tant que le barème et l'avis légal sont en attente. */
export function commissionSnapshot() {
  return { ...COMMISSION_POLICY };
}

/** La commission reste inéligible, même si le dossier est validé, tant que l'avis juridique n'est pas explicitement confirmé. */
export function commissionEligibility({ contractReference, attributionId, declaredConfirmed, transactionStatus, legalApproval = false } = {}) {
  const reasons = [];
  if (legalApproval !== true) reasons.push("Avis juridique préalable requis au Mali.");
  if (text(contractReference).length < 3) reasons.push("Base contractuelle manquante.");
  if (!ID.test(text(attributionId))) reasons.push("Attribution commerciale identifiable manquante.");
  if (declaredConfirmed !== true) reasons.push("Conclusion non confirmée.");
  if (transactionStatus !== TRANSACTION_STATUS.VALIDATED) reasons.push("Transaction non validée.");
  // Le taux est toujours pending dans cette étape : l'avis juridique seul ne suffit pas à autoriser un calcul.
  reasons.push("Barème de commission en attente de validation.");
  return { eligible: false, due: false, payable: false, payer: COMMISSION_POLICY.payer, beneficiary: COMMISSION_POLICY.beneficiary, rate: null, amount: null, reasons };
}
