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
    // Nombre d'annonces incluses dans UN achat (figé dans la ligne) × nombre d'achats. Absent : 1 annonce par achat.
    const included = item.listings_included == null ? 1 : Number(item.listings_included);
    if (!Number.isInteger(included) || included < 1) throw new RangeError("Nombre d'annonces incluses invalide.");
    const count = Number(item.quantity) * included;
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

/**
 * Abonnement : les annonces incluses s'ajoutent au quota gratuit pendant TOUTE la durée achetée (durée du produit × nombre d'achats).
 * Sans `listings_included` : aucune annonce en plus (comportement d'avant). Renvoie [{ count, days }], éventuellement vide.
 */
export function creditsFromSubscriptionItems(items) {
  const lots = [];
  let total = 0;
  for (const item of items ?? []) {
    if (item.listings_included == null) continue;
    const count = Number(item.listings_included);
    const days = Number(item.duration_days) * Number(item.quantity);
    if (!Number.isInteger(count) || count < 1) throw new RangeError("Nombre d'annonces incluses invalide.");
    if (!Number.isInteger(days) || days < 1 || days > MAX_DURATION_DAYS) throw new RangeError("Dur\u00e9e d'abonnement invalide.");
    total += count;
    lots.push({ count, days });
  }
  if (total > MAX_CREDITS_PER_ORDER) throw new RangeError("Trop de cr\u00e9dits dans une seule commande.");
  return lots;
}
