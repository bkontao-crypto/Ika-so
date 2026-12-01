// Retraits des apporteurs, règles pures (TASK-014 étapes 1 et 2, cahier d'ordonnance §20.1). Sans base, sans réseau : testables seules.
// FERMÉ PAR DÉFAUT : seul un `true` explicite ouvre ; une devise sans seuils valides est refusée ; aucun montant ni seuil n'est inscrit ici
// (les seuils de départ sont posés par la migration 109 dans le réglage « payout_limits », réglables par le Superadmin).

export const SWITCH_KEY = "payouts";        // { enabled: true } pour ouvrir les demandes ; absent = coupé
export const MANUAL_KEY = "payout_manual"; // { enabled: true } pour permettre l'exécution MANUELLE (étape 2) ; absent = coupé
export const LIMITS_KEY = "payout_limits";  // { XOF: { min, max, secondApproval } }
export const OPERATORS = Object.freeze({ ORANGE_MONEY: "Orange Money", WAVE: "Wave", MOOV_MONEY: "Moov Money" });
export const OPEN_STATUSES = Object.freeze(["REQUESTED", "APPROVED"]);
export const STATUSES = Object.freeze(["REQUESTED", "APPROVED", "REJECTED", "CANCELLED", "PAID", "FAILED"]);
export const MAX_LIMIT = 1_000_000_000; // plus petite unité de la devise, comme le catalogue commercial
export const CURRENCY = /^[A-Z]{3}$/;
export const REFERENCE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._\-/ ]{3,79}$/; // référence de transaction de l'opérateur : 4 à 80 caractères
export const NOTE_MAX = 500;
export const REASON_MIN = 3;

// Transitions permises. PAID -> FAILED : échec constaté après le versement (régularisation par une écriture liée, jamais de modification).
const TRANSITIONS = Object.freeze({
  REQUESTED: ["APPROVED", "REJECTED", "CANCELLED"],
  APPROVED: ["REJECTED", "PAID", "FAILED"],
  PAID: ["FAILED"],
  REJECTED: [], CANCELLED: [], FAILED: [],
});

const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
const isAmount = (v) => Number.isSafeInteger(v) && v >= 1 && v <= MAX_LIMIT;

/** Interrupteur général des retraits : seul `{ enabled: true }` ouvre. */
export const switchOpen = (raw) => obj(raw).enabled === true;

/** Mode manuel : même règle (seul `true` ouvre). Il ne suffit pas seul : l'interrupteur général doit être ouvert aussi. */
export const manualOpen = (generalRaw, manualRaw) => switchOpen(generalRaw) && obj(manualRaw).enabled === true;

/** Seuils valides d'une entrée, ou null : minimum ≤ maximum, seconde validation entre 1 et le maximum. Ne lève jamais. */
export function validLimit(raw) {
  const v = obj(raw);
  if (!isAmount(v.min) || !isAmount(v.max) || !isAmount(v.secondApproval)) return null;
  if (v.min > v.max || v.secondApproval > v.max) return null;
  return { min: v.min, max: v.max, secondApproval: v.secondApproval };
}

/** Lecture tolérante du réglage : ne garde que les devises bien formées aux seuils valides. */
export function normalizeLimits(raw) {
  const out = {};
  for (const [cur, value] of Object.entries(obj(raw))) {
    if (!CURRENCY.test(cur)) continue;
    const l = validLimit(value);
    if (l) out[cur] = l;
  }
  return out;
}

/**
 * Contrôle d'une demande. `available` : disponible du journal pour (devise, essai/réel) ; `reserved` : demandes ouvertes du même solde.
 * Renvoie { ok: true } ou { ok: false, reason } (motif lisible, en français).
 */
export function checkRequest({ amount, currency, limits, available, reserved }) {
  if (!Number.isSafeInteger(amount) || amount <= 0) return { ok: false, reason: "Montant invalide : un nombre entier positif est attendu." };
  if (!CURRENCY.test(String(currency ?? ""))) return { ok: false, reason: "Devise invalide." };
  const l = normalizeLimits(limits)[currency];
  if (!l) return { ok: false, reason: "Les retraits ne sont pas configurés pour cette devise." };
  if (amount < l.min) return { ok: false, reason: `Montant inférieur au minimum de retrait (${l.min} ${currency}).` };
  if (amount > l.max) return { ok: false, reason: `Montant supérieur au maximum par demande (${l.max} ${currency}).` };
  if (!Number.isSafeInteger(available) || !Number.isSafeInteger(reserved)) return { ok: false, reason: "Solde illisible : demande refusée." };
  const claimable = available - reserved;
  if (amount > claimable) return { ok: false, reason: `Solde insuffisant : ${Math.max(0, claimable)} ${currency} disponible à réclamer.` };
  return { ok: true };
}

/** Moyen de paiement : opérateur connu et nom du titulaire de 2 à 120 caractères. Le numéro est normalisé par l'appelant. */
export function checkMethod({ operator, holderName }) {
  if (!Object.hasOwn(OPERATORS, String(operator ?? ""))) return { ok: false, reason: "Moyen de paiement non accepté : Orange Money, Wave ou Moov Money." };
  const name = String(holderName ?? "").trim();
  if (name.length < 2 || name.length > 120) return { ok: false, reason: "Nom du titulaire du numéro : 2 à 120 caractères." };
  return { ok: true };
}

/** Un changement d'opérateur, de numéro ou de titulaire remet le moyen en vérification. */
export const methodChanged = (before, after) =>
  !before || before.operator !== after.operator || before.phone !== after.phone || before.holder_name !== after.holderName;

// ---------------------------------------------------------------------------------------------------------------------------------
// Étape 2 : validation et exécution manuelle.

/** Transition de statut permise ? (un statut final ne change plus ; PAID ne peut que passer à FAILED). Un nom hérité de l'objet (« toString ») est refusé. */
export const canTransition = (from, to) => Object.hasOwn(TRANSITIONS, String(from ?? "")) && TRANSITIONS[from].includes(to);

/** Seconde validation exigée à partir du seuil (seuil INCLUS : le choix le plus prudent). Sans seuil valide pour la devise : exigée. */
export function needsSecondApproval(amount, limit) {
  const l = validLimit(limit);
  if (!l || !Number.isSafeInteger(amount) || amount <= 0) return true;
  return amount >= l.secondApproval;
}

/** Décision d'un moyen de paiement par l'équipe : VERIFIED ou REJECTED ; un refus demande un motif. */
export function checkVerification({ decision, note }) {
  const d = String(decision ?? "");
  if (d !== "VERIFIED" && d !== "REJECTED") return { ok: false, reason: "Décision attendue : VERIFIED ou REJECTED." };
  const text = String(note ?? "").trim();
  if (text.length > NOTE_MAX) return { ok: false, reason: `Note trop longue (${NOTE_MAX} caractères au plus).` };
  if (d === "REJECTED" && text.length < REASON_MIN) return { ok: false, reason: "Un refus demande un motif (3 caractères au moins)." };
  return { ok: true, decision: d, note: text };
}

/** Motif obligatoire (rejet, échec) : 3 à 500 caractères. */
export function checkReason(raw) {
  const text = String(raw ?? "").trim();
  if (text.length < REASON_MIN || text.length > NOTE_MAX) return { ok: false, reason: `Motif obligatoire : ${REASON_MIN} à ${NOTE_MAX} caractères.` };
  return { ok: true, reason: text };
}

/** Référence de transaction de l'opérateur : OBLIGATOIRE (étape 2), texte de 4 à 80 caractères sans caractères de contrôle. */
export function checkReference(raw) {
  const text = String(raw ?? "").trim().replace(/\s+/g, " ");
  if (!REFERENCE_PATTERN.test(text)) {
    return { ok: false, reason: "Référence de transaction obligatoire : 4 à 80 caractères (lettres, chiffres, espace, point, tiret, tiret bas, barre oblique)." };
  }
  return { ok: true, reference: text };
}

/** Frais du fournisseur absorbés par IKA SÔ : absents ou 0 = aucun ; sinon entier positif dans la plus petite unité de la devise. */
export function checkFee(raw) {
  if (raw === undefined || raw === null || raw === "") return { ok: true, fee: 0 };
  if (!Number.isSafeInteger(raw) || raw < 0 || raw > MAX_LIMIT) return { ok: false, reason: "Frais invalides : un entier positif ou nul est attendu." };
  return { ok: true, fee: raw };
}

/**
 * Solde au moment du versement : le disponible du journal, moins les AUTRES demandes ouvertes, doit couvrir le montant. Si une commission a
 * été reprise depuis la demande, le versement est refusé plutôt que de rendre le solde négatif.
 */
export function checkExecutionBalance({ amount, available, reservedOthers }) {
  if (!Number.isSafeInteger(amount) || !Number.isSafeInteger(available) || !Number.isSafeInteger(reservedOthers)) {
    return { ok: false, reason: "Solde illisible : versement refusé." };
  }
  if (available - reservedOthers < amount) {
    return { ok: false, reason: `Solde insuffisant au moment du versement : ${Math.max(0, available - reservedOthers)} disponible pour ${amount}.` };
  }
  return { ok: true };
}
