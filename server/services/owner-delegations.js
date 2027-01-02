// Délégations Owner Center (DEC-003)
// Un admin n'accède à un module délégable que s'il lui a été attribué par un Superadmin.
import { badRequest, forbidden } from "../lib/errors.js";
import { permissionsForModules } from "../lib/permissions.js";

export const DELEGABLE_MODULES = new Set([
  "dashboard", "overview", "activity", "charts", "trends", "regions",
  "report", "report.pdf", "premium-funnel", "subscriptions", "monitoring",
  "health", "agencies", "crm", "pipeline", "visits", "complaints", "incidents",
  "marketing", "campaigns", "partners", "moderation", "alerts",
  "reviews", "trust", "transactions", "users", "payments", "rules",
]);

// Écran du menu Owner -> module déléguable qui le commande (P1).
// Un écran absent de cette table est réservé au SUPERADMIN (économie, sauvegardes, MFA, etc.).
// Le serveur est l'unique source de vérité : le frontend n'affiche que ce qu'il déclare.
export const SCREEN_MODULE = Object.freeze({
  overview: "overview", activity: "activity", audit: "activity",
  stats: "report", charts: "charts", regions: "regions", reports: "report",
  users: "users", agencies: "agencies", transactions: "transactions",
  requests: "moderation", listings: "moderation", discover: "moderation", campaigns: "moderation", alerts: "alerts",
  reviews: "reviews",
  complaints: "complaints", trust: "trust", "star-requests": "trust",
  payments: "payments", "premium-funnel": "premium-funnel",
  crm: "crm", contacts: "crm", marketing: "marketing",
  rules: "rules", monitoring: "monitoring", health: "health",
});

export function createOwnerDelegations({ db, accounts }) {
  async function requireSuper(userId) {
    const profile = await accounts.requireStaff(userId, "SUPERADMIN");
    return profile;
  }

  return {
    async list(actorId) {
      await requireSuper(actorId);
      return db.query(`select d.user_id, d.module, d.granted_at, u.name
                       from ika_owner_delegations d
                       join ika_users u on u.id = d.user_id
                       order by u.name, d.module`);
    },

    async grant(actorId, targetUserId, module) {
      await requireSuper(actorId);
      if (!DELEGABLE_MODULES.has(module)) throw badRequest("Module non délégable.");
      await db.transaction(async (tx) => {
        const inserted = await tx.query(`insert into ika_owner_delegations (user_id, module, granted_by)
                                          values ($1, $2, $3) on conflict (user_id, module) do nothing
                                          returning user_id`,
                                         [targetUserId, module, actorId]);
        // Journaliser dans la même transaction : une délégation et sa trace réussissent ou échouent ensemble.
        if (inserted[0]) await accounts.audit(actorId, "OWNER_DELEGATION_GRANT", null, `${module} ${targetUserId}`, tx);
      });
      return { ok: true };
    },

    async revoke(actorId, targetUserId, module) {
      await requireSuper(actorId);
      await db.transaction(async (tx) => {
        const removed = await tx.query(
          "delete from ika_owner_delegations where user_id = $1 and module = $2 returning user_id",
          [targetUserId, module],
        );
        // Conserver le contrat idempotent ; tracer uniquement un retrait réellement effectué.
        if (removed[0]) await accounts.audit(actorId, "OWNER_DELEGATION_REVOKE", null, `${module} ${targetUserId}`, tx);
      });
      return { ok: true };
    },

    // Garde des actions Owner sensibles : SUPERADMIN toujours autorisé ; ADMIN seulement sur délégation explicite.
    // MODERATOR reste limité au module de modération et ne traverse jamais les gates agencies/trust/payments.
    async gate(userId, module) {
      const profile = await accounts.requireStaff(userId, "MODERATOR");
      if (profile.staff_role === "SUPERADMIN") return true;
      if (profile.staff_role === "MODERATOR") return module === "moderation";
      if (!DELEGABLE_MODULES.has(module)) return false;
      const rows = await db.query("select 1 from ika_owner_delegations where user_id = $1 and module = $2", [userId, module]);
      return rows.length > 0;
    },

    // Modules accessibles à l'utilisateur connecté (affichage du menu). Le serveur reste la barrière réelle à chaque appel.
    // `screens` : identifiants d'écran autorisés, dérivés côté serveur (P1 — le menu ne décide plus rien).
    async accessFor(userId) {
      const profile = await accounts.requireStaff(userId, "ADMIN");
      if (profile.staff_role === "SUPERADMIN") return { role: "SUPERADMIN", all: true, modules: [...DELEGABLE_MODULES] };
      if (profile.staff_role !== "ADMIN") return { role: profile.staff_role, all: false, modules: [] };
      const rows = await db.query("select module from ika_owner_delegations where user_id = $1", [userId]);
      return { role: "ADMIN", all: false, modules: rows.map((r) => r.module) };
    },

    // Écrans autorisés, dérivés côté serveur des modules délégués (P1).
    // Séparé de accessFor pour ne pas changer son contrat (tests + clients existants).
    /** Permissions d'écriture que l'interface doit connaître avant de proposer un bouton. */
    async uiRights(userId) {
      await accounts.requireStaff(userId, "ADMIN");
      const held = [];
      for (const permission of ["contenu.gerer", "moderation.review"]) {
        try { await accounts.requirePermission(userId, permission); held.push(permission); }
        catch (error) { if (error?.status !== 403) throw error; }
      }
      return held;
    },
    async screensFor(userId) {
      const access = await this.accessFor(userId);
      if (access.all) return Object.keys(SCREEN_MODULE);
      const granted = new Set(access.modules);
      // « Tableau de bord » et « Vue générale » ouvrent le même écran.
      if (granted.has("dashboard")) granted.add("overview");
      return Object.keys(SCREEN_MODULE).filter((s) => granted.has(SCREEN_MODULE[s]));
    },

    // Permissions conférées par les délégations actives d'un utilisateur (P0-1).
    // Utilisé par requirePermission pour ne pas empiler un second contrôle indépendant.
    async delegatedPermissions(userId) {
      const rows = await db.query("select module from ika_owner_delegations where user_id = $1", [userId]);
      return permissionsForModules(rows.map((r) => r.module));
    },

    async canAccess(userId, module) {
      const profile = await accounts.requireStaff(userId, "MODERATOR");
      if (profile.staff_role === "SUPERADMIN") return true;
      if (profile.staff_role === "MODERATOR") return module === "moderation";
      if (profile.staff_role !== "ADMIN") return false;
      if (!DELEGABLE_MODULES.has(module)) return false;
      const rows = await db.query("select 1 from ika_owner_delegations where user_id = $1 and module = $2", [userId, module]);
      return rows.length > 0;
    },
  };
}
