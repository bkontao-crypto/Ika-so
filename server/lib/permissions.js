import { badRequest, forbidden } from "./errors.js";

// Permissions nommées, refus par défaut. Les codes et leur délégabilité sont synchronisés avec les migrations 025, 065, 098, 117 et 118.
// Option A : les permissions administratives sensibles ne sont plus héritées automatiquement par ADMIN ; elles doivent être accordées individuellement par SUPERADMIN.
// Les opérations financières sensibles et les décisions Premium ne peuvent jamais être octroyées individuellement.
const MOD = ["moderation.review", "moderation.restrict", "trust.proof_review"];
const ADMIN_GRANTABLE = ["trust.agency_badge", "trust.badge_remove", "trust.blacklist", "account.ban", "audit.read", "analytics.read", "contenu.gerer"];
const SUPER_ONLY = ["premium.decide", "payments.manage", "staff.role_change", "superadmin.slot_manage", "permissions.grant", "offres.tarifs", "owner.stats"];
// Système économique : tous les droits sont réservés au SUPERADMIN et non délégables (migration 117).
export const ECONOMY_PERMISSIONS = Object.freeze(["economie.modules", "economie.revenus", "economie.paiements", "economie.tarifs", "economie.produits",
  "economie.commissions", "economie.retraits", "economie.remboursements", "economie.partenaires", "economie.campagnes", "economie.rapports"]);

export const ROLE_PERMISSIONS = Object.freeze({
  MODERATOR: Object.freeze([...MOD]),
  ADMIN: Object.freeze([...MOD]),
  SUPERADMIN: Object.freeze([...MOD, ...ADMIN_GRANTABLE, ...SUPER_ONLY, ...ECONOMY_PERMISSIONS]),
});
/** Jamais accordables à titre individuel. */
export const NON_DELEGABLE = Object.freeze(["premium.decide", "payments.manage", "staff.role_change", "superadmin.slot_manage", "permissions.grant", "offres.tarifs", "owner.stats", ...ECONOMY_PERMISSIONS]);
export const ALL_PERMISSIONS = ROLE_PERMISSIONS.SUPERADMIN;

/** `grants` : codes accordés individuellement et non expirés. Permission inconnue ou rôle inconnu : refus. */
export function can(role, permission, grants = []) {
  if (!ALL_PERMISSIONS.includes(permission)) return false;
  if (!Object.hasOwn(ROLE_PERMISSIONS, role)) return false;
  if (ROLE_PERMISSIONS[role].includes(permission)) return true;
  return grants.includes(permission) && !NON_DELEGABLE.includes(permission);
}

/** Règles d'octroi : seul un SUPERADMIN accorde ; jamais à soi-même ; jamais une permission non délégable ; cible = personnel. */
export function assertCanGrant({ actorId, actorRole, targetId, targetRole, permission, reason }) {
  if (!can(actorRole, "permissions.grant")) throw forbidden("Réservé au super administrateur.");
  if (actorId === targetId) throw forbidden("Nul ne peut s'accorder une permission.");
  if (!ALL_PERMISSIONS.includes(permission)) throw badRequest("Permission inconnue.");
  if (NON_DELEGABLE.includes(permission)) throw badRequest("Permission non délégable.");
  if (!["MODERATOR", "ADMIN"].includes(targetRole)) throw badRequest("La cible doit être un administrateur ou un modérateur.");
  if (!String(reason ?? "").trim()) throw badRequest("Motif obligatoire.");
}
