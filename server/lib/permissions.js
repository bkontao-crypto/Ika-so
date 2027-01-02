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

/**
 * M-1 : matrice rôle → permissions effectivement appliquée.
 * Par défaut (aucune lecture en base, ou lecture impossible) c'est la matrice du code ci-dessus.
 * `server/services/permission-matrix.js` la remplace par le contenu de `ika_role_permissions`
 * au démarrage puis périodiquement. Le repli est volontairement la matrice du code : une base
 * illisible ne doit jamais élargir les droits (refus par défaut conservé).
 */
let roleMatrixOverride = null;

/** Remplace la matrice appliquée (appelé par le chargeur de `ika_role_permissions`). */
export function setRolePermissions(matrix) {
  roleMatrixOverride = matrix;
}

/** Revient à la matrice du code (démarrage, erreur de lecture, tests). */
export function resetRolePermissions() {
  roleMatrixOverride = null;
}

/** Permissions d'un rôle, telles qu'appliquées à cet instant. */
export function effectiveRolePermissions(role) {
  const matrix = roleMatrixOverride ?? ROLE_PERMISSIONS;
  return matrix[role] ?? [];
}

/**
 * Table de correspondance module Owner Center -> permissions qu'il confère (P0-1).
 * Une délégation de module accorde ces permissions à un ADMIN, sans empiler un second
 * contrôle indépendant. Seules des permissions DÉLÉGABLES y figurent : les permissions
 * financières et sensibles (NON_DELEGABLE) ne sont jamais conférées par une délégation.
 * « contenu.gerer » (site, partenaires, WhatsApp, écritures CRM) et le badge d'agence par le seul module
 * « agencies » restent à accorder individuellement : leurs effets dépassent l'écran délégué.
 */
export const MODULE_PERMISSIONS = Object.freeze({
  overview: ["analytics.read"],
  dashboard: ["analytics.read"],
  activity: ["audit.read"],
  charts: ["analytics.read"],
  trends: ["analytics.read"],
  regions: ["analytics.read"],
  report: ["analytics.read"],
  "report.pdf": ["analytics.read"],
  "premium-funnel": ["analytics.read"],
  subscriptions: ["analytics.read"],
  monitoring: ["analytics.read"],
  health: ["analytics.read"],
  agencies: ["analytics.read"],
  crm: ["analytics.read"],
  pipeline: ["analytics.read"],
  visits: ["analytics.read"],
  complaints: ["moderation.review"],
  incidents: ["moderation.review"],
  marketing: ["analytics.read"],
  campaigns: [],
  partners: [],
  moderation: ["moderation.review"],
  reviews: ["moderation.review"],
  trust: ["trust.proof_review", "trust.agency_badge", "trust.badge_remove", "trust.blacklist"],
  transactions: ["trust.proof_review"],
  users: [],
  payments: [],
  rules: [],
  alerts: [],
});

/** Permissions conférées par un ensemble de modules délégués (jamais une permission non délégable). */
export function permissionsForModules(modules = []) {
  const out = new Set();
  for (const m of modules) for (const p of MODULE_PERMISSIONS[m] ?? []) if (!NON_DELEGABLE.includes(p)) out.add(p);
  return out;
}

/** `grants` : codes accordés individuellement et non expirés. Permission inconnue ou rôle inconnu : refus. */
export function can(role, permission, grants = []) {
  if (!ALL_PERMISSIONS.includes(permission)) return false;
  const matrix = roleMatrixOverride ?? ROLE_PERMISSIONS;
  if (!Object.hasOwn(matrix, role)) return false;
  if (effectiveRolePermissions(role).includes(permission)) return true;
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
