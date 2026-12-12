// M-1 : la matrice rôle → permissions est réellement lue depuis `ika_role_permissions`.
//
// Historique : la migration 025 a créé `ika_permissions`, `ika_role_permissions` et
// `ika_user_permissions`, mais seul le code (`server/lib/permissions.js`) était consulté.
// La table `ika_role_permissions` était donc morte : un développeur qui y modifiait un droit
// n'obtenait aucun effet, ce qui est un piège (dette de conception relevée par l'audit).
//
// Désormais : au démarrage, puis toutes les 60 s, la matrice est relue en base et appliquée.
// Règles de sûreté :
//   - lecture impossible (table absente, base indisponible) → on conserve la matrice du code ;
//   - une permission inconnue du code est ignorée (jamais d'élargissement silencieux) ;
//   - une permission NON DÉLÉGABLE ne peut pas être retirée à SUPERADMIN par la base
//     (verrou de sécurité : le super administrateur garde toujours ses droits non déléguables) ;
//   - un rôle absent de la base conserve la matrice du code pour ce rôle.
import { ROLE_PERMISSIONS, ALL_PERMISSIONS, NON_DELEGABLE, setRolePermissions, resetRolePermissions } from "../lib/permissions.js";

const ROLES = Object.freeze(["MODERATOR", "ADMIN", "SUPERADMIN"]);

/**
 * Construit la matrice appliquée à partir des lignes de `ika_role_permissions`.
 * `rows` : [{ role, permission_code }]. Fonction pure, testable sans base.
 */
export function buildMatrix(rows) {
  const byRole = new Map(ROLES.map((r) => [r, new Set()]));
  for (const row of rows ?? []) {
    if (!byRole.has(row.role)) continue; // rôle inconnu : ignoré
    if (!ALL_PERMISSIONS.includes(row.permission_code)) continue; // code inconnu du code : ignoré
    byRole.get(row.role).add(row.permission_code);
  }
  const matrix = {};
  for (const role of ROLES) {
    const fromDb = byRole.get(role);
    // Rôle sans aucune ligne : on garde la matrice du code (une base partiellement vide
    // ne doit pas retirer tous les droits d'un rôle par accident).
    if (!fromDb.size) { matrix[role] = [...ROLE_PERMISSIONS[role]]; continue; }
    const set = new Set(fromDb);
    // Verrou : les permissions non déléguables restent acquises à SUPERADMIN.
    if (role === "SUPERADMIN") for (const p of NON_DELEGABLE) set.add(p);
    matrix[role] = [...set].sort();
  }
  return matrix;
}

/** Vrai si la matrice lue diffère de la matrice du code (utile pour journaliser un écart). */
export function differsFromCode(matrix) {
  return ROLES.some((role) => {
    const a = [...(matrix[role] ?? [])].sort().join(",");
    const b = [...ROLE_PERMISSIONS[role]].sort().join(",");
    return a !== b;
  });
}

/**
 * Lit `ika_role_permissions` et applique la matrice. Renvoie { applied, changed }.
 * N'échoue jamais : en cas d'erreur, la matrice du code reste en vigueur.
 */
export async function loadRolePermissions(db, { logger } = {}) {
  try {
    const rows = await db.query("select role, permission_code from ika_role_permissions");
    const matrix = buildMatrix(rows);
    setRolePermissions(matrix);
    const changed = differsFromCode(matrix);
    if (changed) logger?.warn?.("permissions_matrice_base", { effet: "la matrice appliquée diffère de server/lib/permissions.js ; la base fait foi" });
    return { applied: true, changed };
  } catch (error) {
    resetRolePermissions();
    logger?.warn?.("permissions_matrice_illisible", { code: error?.code ?? "UNKNOWN", effet: "matrice du code conservée (refus par défaut)" });
    return { applied: false, changed: false };
  }
}

/** Charge puis relit périodiquement (plusieurs instances voient les changements sans redéploiement). */
export function startRolePermissionsLoader(db, { logger, intervalMs = 60_000 } = {}) {
  const timer = setInterval(() => { loadRolePermissions(db, { logger }).catch(() => undefined); }, intervalMs);
  timer.unref?.();
  return timer;
}
