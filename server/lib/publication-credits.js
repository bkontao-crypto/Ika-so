// Publication payante (Phase 3B, cahier d'ordonnance du 28/11/2026, §4) : règles pures, sans base de données.
// Le quota gratuit reste celui qui existe déjà (plafond d'annonces actives du compte, réglage officiel du superadmin).
// Au-delà du quota, et seulement si la monétisation permet le module PUBLICATION, une annonce consomme un crédit de publication payé.

export const MAX_CREDITS_PER_ORDER = 1000;
export const MAX_DURATION_DAYS = 3660;

/**
 * Vrai si une NOUVELLE annonce dépasse le quota gratuit.
 * `cap` : plafond d'annonces actives (0 ou absent = illimité). `used` : annonces actives du compte (en attente ou publiées).
 * `bonus` : annonces actives qui ont déjà consommé un crédit payé (elles ne comptent pas dans le quota gratuit).
 */
export function needsCredit({ cap, used, bonus = 0 }) {
  const limit = Number(cap);
  if (!Number.isInteger(limit) || limit <= 0) return false;
  const free = Math.max(0, Number(used) - Math.max(0, Number(bonus) || 0));
  return free >= limit;
}

/**
 * Crédits donnés par les lignes FIGÉES d'une commande payée : une ligne = `quantity` crédits de `duration_days` jours chacun.
 * Renvoie [{ count, days }]. Lève une erreur si la quantité ou la durée est invalide (aucun crédit sans durée).
 */
export function creditsFromItems(items) {
  const lots = [];
  let total = 0;
  for (const item of items ?? []) {
    const count = Number(item.quantity);
    const days = Number(item.duration_days);
    if (!Number.isInteger(count) || count < 1) throw new RangeError("Quantité de crédits invalide.");
    if (!Number.isInteger(days) || days < 1 || days > MAX_DURATION_DAYS) throw new RangeError("Durée de publication invalide.");
    total += count;
    lots.push({ count, days });
  }
  if (!lots.length) throw new RangeError("Commande sans ligne : aucun crédit à donner.");
  if (total > MAX_CREDITS_PER_ORDER) throw new RangeError("Trop de crédits dans une seule commande.");
  return lots;
}
