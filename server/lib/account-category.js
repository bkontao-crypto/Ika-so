// Catégories de comptes du système économique (cahier d'ordonnance du 28/11/2026, §3.2 niveau 3).
// Fonctions pures. Aucune catégorie nouvelle n'est inventée : chacune correspond à une donnée existante,
// sauf « Propriétaire professionnel » (décision du propriétaire du 28/11/2026) et « Partenaire » (programme des apporteurs, Phase 4).

export const PRO_OWNER_ROLE = "Propriétaire professionnel";
export const AGENCY_ROLE = "Agence immobilière";

export const CATEGORY_KEYS = Object.freeze(["STANDARD", "ADVERTISER", "AGENCY", "PREMIUM", "PRO_OWNER", "PARTNER", "ADMIN"]);
export const CATEGORY_LABELS = Object.freeze({
  STANDARD: "Compte standard",
  ADVERTISER: "Compte annonceur",
  AGENCY: "Compte agence",
  PREMIUM: "Compte Premium",
  PRO_OWNER: "Propriétaire professionnel",
  PARTNER: "Compte partenaire",
  ADMIN: "Compte administrateur",
});
export const CATEGORY_HINTS = Object.freeze({
  STANDARD: "Membre sans statut d'annonceur.",
  ADVERTISER: "Demande « Devenir annonceur » approuvée.",
  AGENCY: "Type de compte Agence attribué après approbation de la demande et acceptation du justificatif RCCM.",
  PREMIUM: "Abonnement Premium en cours (s'ajoute à la catégorie de base).",
  PRO_OWNER: "Personne physique ou morale possédant plusieurs biens et gérant directement son patrimoine, sans être agence.",
  PARTNER: "Programme des apporteurs d'affaires (aucun compte ne relève encore de cette catégorie).",
  ADMIN: "Modérateur, administrateur ou Superadmin (s'ajoute à la catégorie de base).",
});

/** Statut Agence effectif : type persistant, rôle déclaré, demande approuvée et justificatif accepté. */
export function isAgencyVerified({ accountType = "CLIENT", displayRole = "", agencyApproved = false, agencyVerified = false } = {}) {
  return accountType === "AGENCY"
    && displayRole === AGENCY_ROLE
    && agencyApproved === true
    && agencyVerified === true;
}

/**
 * Catégories d'un compte : une catégorie de base exclusive (agence > propriétaire professionnel > annonceur > standard)
 * plus les catégories qui s'y ajoutent (Premium, administrateur, partenaire).
 * Un service est autorisé si au moins une de ces catégories l'est (règle documentée dans ARCHITECTURE_MONETISATION.md).
 */
export function resolveCategories({ staffRole = "USER", displayRole = "", accountType = "CLIENT", premiumUntil = null, advertiser = false, agencyApproved = false, agencyVerified = false, partner = false } = {}, now = new Date()) {
  const out = [];
  if (isAgencyVerified({ accountType, displayRole, agencyApproved, agencyVerified })) out.push("AGENCY");
  else if (displayRole === PRO_OWNER_ROLE) out.push("PRO_OWNER");
  else if (advertiser === true) out.push("ADVERTISER");
  else out.push("STANDARD");
  if (premiumUntil && new Date(premiumUntil) > now) out.push("PREMIUM");
  if (partner === true) out.push("PARTNER");
  if (["MODERATOR", "ADMIN", "SUPERADMIN"].includes(staffRole)) out.push("ADMIN");
  return out;
}
