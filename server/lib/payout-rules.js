// Retraits des apporteurs, règles pures (TASK-014 étape 1, cahier d'ordonnance §20.1). Sans base, sans réseau : testables seules.
// FERMÉ PAR DÉFAUT : seul un `true` explicite ouvre ; une devise sans seuils valides est refusée ; aucun montant ni seuil n'est inscrit ici
// (les seuils de départ sont posés par la migration 109 dans le réglage « payout_limits », réglables par le Superadmin).

export const SWITCH_KEY = "payouts";        // { enabled: true } pour ouvrir les demandes ; absent = coupé
export const LIMITS_KEY = "payout_limits";  // { XOF: { min, max, secondApproval } }
export const OPERATORS = Object.freeze({ ORANGE_MONEY: "Orange Money", WAVE: "Wave", MOOV_MONEY: "Moov Money" });
export const OPEN_STATUSES = Object.freeze(["REQUESTED", "APPROVED"]);
export const STATUSES = Object.freeze(["REQUESTED", "APPROVED", "REJECTED", "CANCELLED", "PAID", "FAILED"]);
export const MAX_LIMIT = 1_000_000_000; // plus petite unité de la devise, comme le catalogue commercial
export const CURRENCY = /^[A-Z]{3}$/;

const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
const isAmount = (v) => Number.isSafeInteger(v) && v >= 1 && v <= MAX_LIMIT;

/** Interrupteur général des retraits : seul `{ enabled: true }` ouvre. */
export const switchOpen = (raw) => obj(raw).enabled === true;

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
