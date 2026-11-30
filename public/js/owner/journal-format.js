// Journal financier (Owner Center) : formats et libellés. Fonctions pures, sans DOM : testables sous Node.
// Les montants du serveur sont des entiers dans la plus petite unité de la devise (§19, §24 du cahier d'ordonnance).

export const TYPE_LABEL = Object.freeze({
  COLLECTION: "Encaissement", PLATFORM_REVENUE: "Revenu de la plateforme", PARTNER_COMMISSION: "Commission partenaire", AGENCY_COMMISSION: "Commission agence",
  THIRD_PARTY_DUE: "Somme due à un tiers", REFUND: "Remboursement", PAYOUT: "Retrait", ADJUSTMENT: "Ajustement", PROVIDER_FEE: "Frais du fournisseur", OTHER: "Autre",
});
export const ORIGIN_LABEL = Object.freeze({ PAYMENT: "Paiement", BACKFILL: "Reprise de l'historique", MANUAL: "Saisie manuelle", SPLIT: "Répartition", REFERRAL: "Commission d'apporteur" });

const fractionDigits = (currency) => {
  try { return new Intl.NumberFormat("fr-FR", { style: "currency", currency }).resolvedOptions().maximumFractionDigits; } catch { return 0; }
};

/** Montant lisible : « 25 000 FCFA » pour XOF, « 12,50 EUR » pour une devise à deux décimales. Montant non entier sûr : « — », jamais un chiffre inventé. */
export function money(amount, currency) {
  if (!Number.isSafeInteger(amount)) return "—";
  const digits = fractionDigits(currency);
  const text = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(Math.abs(amount) / 10 ** digits);
  return `${amount < 0 ? "−" : ""}${text} ${currency === "XOF" ? "FCFA" : currency}`;
}

/** Comme money(), avec « + » devant une entrée. */
export const signed = (amount, currency) => (amount > 0 ? `+${money(amount, currency)}` : money(amount, currency));

/** Date de l'événement (occurredAt), en UTC et dite telle quelle : une écriture de reprise garde sa date d'origine. */
export const whenText = (iso) => (iso ? `${new Date(iso).toLocaleString("fr-FR", { timeZone: "UTC" })} UTC` : "—");

/** Un remboursement saisi avant la confirmation du fournisseur n'a pas de référence : on le dit (le champ n'est jamais masqué). */
export const providerRefText = (entry) => (entry.providerRef ? entry.providerRef : entry.type === "REFUND" ? "non renseignée" : "—");

const KEYS = ["type", "currency", "origin", "from", "to", "paymentId", "orderId", "cursor", "limit"];
/** Paramètres d'adresse : seulement les champs connus et non vides. La devise est mise en majuscules. */
export function filtersToQuery(filters = {}) {
  const query = new URLSearchParams();
  for (const key of KEYS) {
    let value = String(filters[key] ?? "").trim();
    if (key === "currency") value = value.toUpperCase();
    if (value) query.set(key, value);
  }
  return query.toString();
}
