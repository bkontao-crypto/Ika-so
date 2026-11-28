// Règles pures des commandes commerciales (Phase 2). Aucun accès base ici : testable sans PostgreSQL.
// STATUTS : proposition à valider par le propriétaire face au §17.2 du cahier d'ordonnance (non disponible dans le dépôt).

export const ORDER_STATUSES = ["DRAFT", "PENDING_PAYMENT", "PAID", "FULFILLED", "CANCELLED", "EXPIRED", "FAILED", "REFUNDED"];

/** Transitions autorisées. Les statuts absents comme clé (CANCELLED, EXPIRED, FAILED, REFUNDED) sont définitifs. */
export const ORDER_TRANSITIONS = {
  DRAFT: ["PENDING_PAYMENT", "CANCELLED"],
  PENDING_PAYMENT: ["PAID", "FAILED", "EXPIRED", "CANCELLED"],
  PAID: ["FULFILLED", "REFUNDED"],
  FULFILLED: ["REFUNDED"],
};

export const canTransition = (from, to) => (ORDER_TRANSITIONS[from] ?? []).includes(to);

/** Montant d'une ligne, en unité mineure du produit (entier, jamais de décimale). PERCENT : base fournie par l'appelant (commission). */
export function lineAmount({ pricingMode, unitAmount, rateBp = null, quantity = 1, base = null }) {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 1000) throw new RangeError("Quantité invalide.");
  if (pricingMode === "PERCENT") {
    if (!Number.isInteger(rateBp) || !Number.isInteger(base) || base < 0) throw new RangeError("Commission : taux et base entiers obligatoires.");
    return Math.floor((base * rateBp) / 10000) * quantity;
  }
  if (!Number.isInteger(unitAmount) || unitAmount < 0) throw new RangeError("Montant invalide.");
  return unitAmount * quantity;
}
