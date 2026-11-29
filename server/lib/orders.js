// Règles pures des commandes commerciales (Phase 2). Aucun accès base ici : testable sans PostgreSQL.
// Statuts : §17.2 du cahier d'ordonnance (v1.0 du 28/11/2026). Toute transition absente du tableau est refusée côté serveur.

export const ORDER_STATUSES = Object.freeze(["DRAFT", "PENDING", "PAYMENT_INITIATED", "PAID", "FAILED", "CANCELLED", "REFUND_REQUESTED", "REFUNDED", "ACTIVATED", "EXPIRED"]);

export const ORDER_LABELS = Object.freeze({
  DRAFT: "Brouillon", PENDING: "En attente", PAYMENT_INITIATED: "Paiement initié", PAID: "Paiement confirmé", FAILED: "Échec",
  CANCELLED: "Annulée", REFUND_REQUESTED: "Remboursement demandé", REFUNDED: "Remboursée", ACTIVATED: "Service activé", EXPIRED: "Service expiré",
});

// Une confirmation du fournisseur arrivée en retard (après échec ou annulation) reste honorée : l'argent a été reçu, il doit être tracé.
// PAYMENT_INITIATED → PAYMENT_INITIATED : nouvelle tentative de paiement (tracée dans l'historique).
export const ORDER_TRANSITIONS = Object.freeze({
  DRAFT: ["PENDING", "CANCELLED"],
  PENDING: ["PAYMENT_INITIATED", "PAID", "CANCELLED", "FAILED"],
  PAYMENT_INITIATED: ["PAID", "FAILED", "CANCELLED", "PAYMENT_INITIATED"],
  FAILED: ["PAYMENT_INITIATED", "PAID", "CANCELLED"],
  CANCELLED: ["PAID"],
  PAID: ["ACTIVATED", "REFUND_REQUESTED", "REFUNDED"],
  ACTIVATED: ["EXPIRED", "REFUND_REQUESTED", "REFUNDED"],
  REFUND_REQUESTED: ["REFUNDED", "PAID", "ACTIVATED"],
  EXPIRED: ["REFUND_REQUESTED", "REFUNDED"],
  REFUNDED: [],
});

export const canTransition = (from, to) => (ORDER_TRANSITIONS[from] ?? []).includes(to);
export const nextStatuses = (from) => [...(ORDER_TRANSITIONS[from] ?? [])];

/** Montant d'une ligne, en unité mineure de la devise (entier sûr, jamais de décimale). PERCENT : base fournie par l'appelant (commission). */
export function lineAmount({ pricingMode, unitAmount, rateBp = null, quantity = 1, base = null }) {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 1000) throw new RangeError("Quantité invalide.");
  let total;
  if (pricingMode === "PERCENT") {
    if (!Number.isInteger(rateBp) || !Number.isInteger(base) || base < 0) throw new RangeError("Commission : taux et base entiers obligatoires.");
    total = Math.floor((base * rateBp) / 10000) * quantity;
  } else {
    if (!Number.isInteger(unitAmount) || unitAmount < 0) throw new RangeError("Montant invalide.");
    total = unitAmount * quantity;
  }
  if (!Number.isSafeInteger(total)) throw new RangeError("Montant trop élevé.");
  return total;
}
