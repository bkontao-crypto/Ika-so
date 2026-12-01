// Retraits (Owner Center et espace de l'apporteur) : libellés, formats et règles d'affichage. Fonctions pures, sans DOM : testables sous Node.
// Elles ne décident de rien : montant, statut, solde, droits et seconde validation sont revérifiés par le serveur à chaque appel.
// Les montants sont des entiers dans la plus petite unité de la devise ; jamais de somme entre devises ni entre essai et réel.

const digitsOf = (currency) => {
  try { return new Intl.NumberFormat("fr-FR", { style: "currency", currency }).resolvedOptions().maximumFractionDigits; } catch { return 0; }
};
export const unitLabel = (currency) => (currency === "XOF" ? "FCFA" : currency);

/** Même règle que `money` du journal financier (public/js/owner/journal-format.js), vérifiée par test. Montant non entier sûr : « — ». */
export function money(amount, currency) {
  if (!Number.isSafeInteger(amount)) return "—";
  const digits = digitsOf(currency);
  const text = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(Math.abs(amount) / 10 ** digits);
  return `${amount < 0 ? "−" : ""}${text} ${unitLabel(currency)}`;
}

/** Montant saisi (unité principale : « 5 000 », « 12,50 ») → entier dans la plus petite unité, ou null s'il est illisible, nul, trop précis ou trop grand. */
export function toMinor(text, currency) {
  const raw = String(text ?? "").replace(/[\s\u202f\u00a0]/g, "").replace(",", ".");
  const match = /^(\d+)(?:\.(\d*))?$/.exec(raw);
  if (!match) return null;
  const digits = digitsOf(currency);
  const fraction = match[2] ?? "";
  if (fraction.length > digits) return null;
  const n = Number(`${match[1]}${fraction.padEnd(digits, "0")}`);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

/** Entier dans la plus petite unité → texte à saisir (« 5000 », « 12,50 »). */
export function fromMinor(amount, currency) {
  if (!Number.isSafeInteger(amount)) return "";
  const digits = digitsOf(currency);
  return digits ? (amount / 10 ** digits).toFixed(digits).replace(".", ",") : String(amount);
}

/** Frais saisis (facultatifs) : vide ou zéro = aucun frais ; sinon montant positif lisible. */
export function parseFee(text, currency) {
  const raw = String(text ?? "").replace(/[\s\u202f\u00a0]/g, "");
  if (raw === "" || /^0+(?:[.,]0*)?$/.test(raw)) return { ok: true, fee: 0 };
  const fee = toMinor(raw, currency);
  return fee === null ? { ok: false } : { ok: true, fee };
}

/** Seconde validation exigée à partir du seuil (seuil inclus) ; sans seuils valides : exigée. Même règle que le serveur, qui décide seul. */
export function needsSecond(amount, limit) {
  const ok = (v) => Number.isSafeInteger(v) && v >= 1;
  const l = limit ?? {};
  if (!ok(l.min) || !ok(l.max) || !ok(l.secondApproval) || l.min > l.max || l.secondApproval > l.max) return true;
  if (!Number.isSafeInteger(amount) || amount <= 0) return true;
  return amount >= l.secondApproval;
}

export const OPEN_STATUSES = Object.freeze(["REQUESTED", "APPROVED"]);
export const STATUS_LABEL = Object.freeze({
  REQUESTED: "En attente de validation", APPROVED: "Validée", REJECTED: "Rejetée", CANCELLED: "Annulée", PAID: "Payée", FAILED: "Échec constaté",
});
export const STATUS_TONE = Object.freeze({ REQUESTED: "warn", APPROVED: "info", REJECTED: "bad", CANCELLED: "neutral", PAID: "ok", FAILED: "bad" });
export const METHOD_STATUS_LABEL = Object.freeze({ PENDING: "En attente de vérification", VERIFIED: "Vérifié", REJECTED: "Refusé" });
export const METHOD_STATUS_TONE = Object.freeze({ PENDING: "warn", VERIFIED: "ok", REJECTED: "bad" });
export const EVENT_LABEL = Object.freeze({
  METHOD_SET: "Moyen de paiement enregistré", METHOD_CHANGED: "Moyen de paiement changé", METHOD_VERIFIED: "Moyen de paiement vérifié", METHOD_REJECTED: "Moyen de paiement refusé",
  REQUESTED: "Demande envoyée", CANCELLED: "Demande annulée", APPROVED: "Demande validée", SECOND_APPROVED: "Seconde validation donnée",
  REJECTED: "Demande rejetée", PAID: "Versement enregistré", FAILED: "Échec constaté",
  PROVIDER_STARTED: "Déboursement PayDunya préparé", PROVIDER_UNKNOWN: "Statut fournisseur incertain", PROVIDER_STATUS: "Statut PayDunya vérifié",
  PROVIDER_PAID: "Déboursement PayDunya confirmé", PROVIDER_FAILED: "Échec PayDunya confirmé",
});
export const ACTION_LABEL = Object.freeze({
  history: "Historique", verify: "Vérifier le moyen", approve: "Valider", second: "Seconde validation", reject: "Rejeter", execute: "Enregistrer le versement",
  providerExecute: "Payer via PayDunya", providerCheck: "Vérifier PayDunya", fail: "Signaler un échec",
});
/** Filtre de la liste de l'équipe : [valeur envoyée au serveur, libellé]. */
export const FILTERS = Object.freeze([["", "Toutes les demandes"], ...Object.entries(STATUS_LABEL)]);

/**
 * Boutons à montrer pour une demande de la liste de l'équipe. C'est de l'affichage : le serveur revérifie permission, interrupteurs, statut,
 * moyen de paiement, seconde validation et auteur à chaque appel, et refuse ce qui n'est pas permis.
 */
export function rowActions(r, { enabled = false, manual = false, provider = false, providerConfigured = false, superadmin = false, userId = null } = {}) {
  const out = ["history"];
  const open = OPEN_STATUSES.includes(r.status);
  if (open && r.methodStatus === "PENDING") out.push("verify");
  if (r.status === "REQUESTED") {
    if (enabled && r.methodStatus === "VERIFIED") out.push("approve");
    out.push("reject");
  }
  if (r.status === "APPROVED") {
    const waiting = r.secondRequired === true && !r.secondApprovedBy;
    if (waiting && superadmin && r.approvedBy !== userId) out.push("second");
    const automaticOrange = !r.test && r.currency === "XOF" && r.operator === "ORANGE_MONEY";
    if (!waiting && enabled && manual && !r.providerName && !(provider && providerConfigured && automaticOrange)) out.push("execute");
    if (!waiting && enabled && provider && providerConfigured && automaticOrange && !r.providerName) out.push("providerExecute");
    const providerInFlight = r.providerName === "paydunya" && !["FAILED"].includes(r.providerStatus);
    if (providerInFlight && r.providerCheckable && ["CREATED", "PENDING", "UNKNOWN", "SUCCESS"].includes(r.providerStatus)) out.push("providerCheck");
    if (!providerInFlight) out.push("reject", "fail");
  }
  if (r.status === "PAID" && superadmin) out.push("fail");
  return out;
}

/** Soldes que l'apporteur peut réclamer : une ligne par devise et par nature (essai ou réel), jamais fusionnées. */
export const claimableBalances = (balances) => (balances ?? []).filter((b) => Number.isSafeInteger(b.claimable) && b.claimable > 0);

/** Seuils d'une devise, en phrase ; une devise sans seuils n'est pas ouverte. */
export function limitText(limits, currency) {
  const l = limits?.[currency];
  return l ? `Minimum ${money(l.min, currency)}, maximum ${money(l.max, currency)} par demande.` : "Les retraits ne sont pas configurés pour cette devise.";
}
