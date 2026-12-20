// Option A : les permissions administratives sensibles ne sont accordées à ADMIN que par octroi explicite.
// Les permissions de base de modération restent héritées ; les permissions financières et de gouvernance restent SUPERADMIN-only.
// Fausse base de données : aucun accès réseau ni PostgreSQL.
import test from "node:test";
import assert from "node:assert/strict";
import { createAccounts } from "../server/services/accounts.js";
import { createTrust } from "../server/services/trust.js";
import { createPayments } from "../server/services/payments.js";
import { ALL_PERMISSIONS } from "../server/lib/permissions.js";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

function fakeDb({ role = "USER", status = "ACTIVE", grants = [] } = {}) {
  const calls = [];
  const query = async (sql, params = []) => {
    calls.push({ sql, params });
    if (/select \* from ika_profiles/.test(sql)) return [{ user_id: params[0], staff_role: role, account_status: status }];
    if (/from ika_user_permissions/.test(sql)) return grants.map((permission_code) => ({ permission_code }));
    return [];
  };
  return { calls, query, transaction: async (fn) => fn({ query }) };
}
const accountsFor = (opts) => { const db = fakeDb(opts); return { db, acc: createAccounts({ db, config: {} }) }; };
const outcome = async (p) => { try { await p; return "ok"; } catch (e) { return `${e.status}:${e.message}`; } };

const ROLES = ["USER", "MODERATOR", "ADMIN", "SUPERADMIN"];
const STATUSES = ["ACTIVE", "RESTRICTED", "BANNED"];
// Les cinq contrôles migrés dans server/services/trust.js : permission nommée ↔ rang qu'elle remplace.
const ROLE_BASED = [
  ["trust.proof_review", "MODERATOR"],
  ["moderation.review", "MODERATOR"],
  ["moderation.review", undefined],
  ["moderation.restrict", "MODERATOR"],
];

const ADMIN_GRANTABLE = [
  "trust.agency_badge", "trust.badge_remove", "trust.blacklist", "account.ban",
  "audit.read", "analytics.read", "contenu.gerer",
];

test("requirePermission : les droits de base suivent le rôle et l'état du compte", async () => {
  for (const [permission, minimum] of ROLE_BASED) {
    for (const role of ROLES) {
      for (const status of STATUSES) {
        const { acc } = accountsFor({ role, status });
        const before = await outcome(acc.requireStaff("u1", minimum));
        const after = await outcome(acc.requirePermission("u1", permission));
        if (status === "BANNED") assert.equal(after, "403:Compte bloqué.", `${permission} / ${role} / ${status}`);
        else if (status === "RESTRICTED") assert.equal(after, "403:Compte restreint : droits de modération suspendus.", `${permission} / ${role} / ${status}`);
        else assert.equal(after, before, `${permission} / ${role} / ${status}`);
      }
    }
  }
});

test("Option A : les permissions administratives sensibles exigent un octroi explicite", async () => {
  for (const permission of ADMIN_GRANTABLE) {
    assert.match(await outcome(accountsFor({ role: "ADMIN" }).acc.requirePermission("u1", permission)), /^403:/, permission);
    assert.equal(await outcome(accountsFor({ role: "ADMIN", grants: [permission] }).acc.requirePermission("u1", permission)), "ok", permission);
    assert.match(await outcome(accountsFor({ role: "MODERATOR" }).acc.requirePermission("u1", permission)), /^403:/, permission);
    assert.equal(await outcome(accountsFor({ role: "MODERATOR", grants: [permission] }).acc.requirePermission("u1", permission)), "ok", permission);
    assert.equal(await outcome(accountsFor({ role: "SUPERADMIN" }).acc.requirePermission("u1", permission)), "ok", permission);
    assert.match(await outcome(accountsFor({ role: "USER", grants: [permission] }).acc.requirePermission("u1", permission)), /^403:/, permission);
  }
});

test("requirePermission : refus par défaut (permission inconnue, compte ordinaire, banni, restreint)", async () => {
  assert.match(await outcome(accountsFor({ role: "SUPERADMIN" }).acc.requirePermission("u1", "permission.inconnue")), /^403:/);
  assert.match(await outcome(accountsFor({ role: "USER" }).acc.requirePermission("u1", "trust.proof_review")), /^403:/);
  assert.equal(await outcome(accountsFor({ role: "ADMIN", status: "BANNED" }).acc.requirePermission("u1", "trust.blacklist")), "403:Compte bloqué.");
  assert.match(await outcome(accountsFor({ role: "ADMIN", status: "RESTRICTED" }).acc.requirePermission("u1", "trust.blacklist")), /restreint/);
  assert.match(await outcome(accountsFor({ role: "ADMIN" }).acc.requirePermission("u1", "trust.blacklist")), /^403:/);
});

test("requirePermission : le message dépend du niveau (modération / administrateurs), comme avant", async () => {
  assert.equal(await outcome(accountsFor({ role: "USER" }).acc.requirePermission("u1", "trust.proof_review")), "403:Réservé à la modération.");
  assert.equal(await outcome(accountsFor({ role: "MODERATOR" }).acc.requirePermission("u1", "trust.blacklist")), "403:Réservé aux administrateurs.");
});

test("requirePermission : une permission accordée individuellement ouvre l'accès à un modérateur", async () => {
  const { acc } = accountsFor({ role: "MODERATOR", grants: ["trust.blacklist"] });
  assert.equal(await outcome(acc.requirePermission("u1", "trust.blacklist")), "ok");
  assert.match(await outcome(acc.requirePermission("u1", "trust.badge_remove")), /^403:/, "seule la permission accordée est ouverte");
});

test("requirePermission : une permission non délégable accordée par erreur n'ouvre rien", async () => {
  const { acc } = accountsFor({ role: "ADMIN", grants: ["staff.role_change", "permissions.grant"] });
  assert.match(await outcome(acc.requirePermission("u1", "staff.role_change")), /^403:/);
  assert.match(await outcome(acc.requirePermission("u1", "permissions.grant")), /^403:/);
});

test("requirePermission : une permission accordée ne contourne ni le blocage ni la restriction du compte", async () => {
  assert.equal(await outcome(accountsFor({ role: "MODERATOR", status: "BANNED", grants: ["trust.blacklist"] }).acc.requirePermission("u1", "trust.blacklist")), "403:Compte bloqué.");
  assert.match(await outcome(accountsFor({ role: "MODERATOR", status: "RESTRICTED", grants: ["trust.blacklist"] }).acc.requirePermission("u1", "trust.blacklist")), /restreint/);
});

test("requirePermission : un compte ordinaire n'obtient rien d'une ligne de permission, et la base n'est pas interrogée pour rien", async () => {
  const { acc, db } = accountsFor({ role: "USER", grants: ["trust.blacklist"] });
  assert.match(await outcome(acc.requirePermission("u1", "trust.blacklist")), /^403:/);
  assert.equal(db.calls.filter((c) => /ika_user_permissions/.test(c.sql)).length, 0);
  const admin = accountsFor({ role: "ADMIN", grants: ["trust.blacklist"] });
  await admin.acc.requirePermission("u1", "trust.blacklist");
  assert.equal(admin.db.calls.filter((c) => /ika_user_permissions/.test(c.sql)).length, 1, "l'ADMIN doit charger son octroi explicite");
  const adminWithoutGrant = accountsFor({ role: "ADMIN" });
  assert.match(await outcome(adminWithoutGrant.acc.requirePermission("u1", "trust.blacklist")), /^403:/);
  assert.equal(adminWithoutGrant.db.calls.filter((c) => /ika_user_permissions/.test(c.sql)).length, 1, "l'absence d'octroi est vérifiée côté base");
});

test("requirePermission : les permissions expirées sont écartées par la requête", async () => {
  const { acc, db } = accountsFor({ role: "MODERATOR" });
  await outcome(acc.requirePermission("u1", "trust.blacklist"));
  const q = db.calls.find((c) => /ika_user_permissions/.test(c.sql));
  assert.match(q.sql, /expires_at is null or expires_at > now\(\)/);
  assert.deepEqual(q.params, ["u1"]);
});

// CHANGEMENT DE DROITS DÉCIDÉ PAR LE PROPRIÉTAIRE (lot 4) : le prix d'une offre n'est plus un droit d'administrateur par défaut.
test("offres.tarifs et paiements sensibles : Superadmin seulement, même avec un octroi individuel", async () => {
  assert.equal(await outcome(accountsFor({ role: "SUPERADMIN" }).acc.requirePermission("u1", "offres.tarifs")), "ok");
  assert.equal(await outcome(accountsFor({ role: "ADMIN" }).acc.requirePermission("u1", "offres.tarifs")), "403:Réservé aux administrateurs.");
  assert.equal(await outcome(accountsFor({ role: "MODERATOR" }).acc.requirePermission("u1", "offres.tarifs")), "403:Réservé aux administrateurs.");
  assert.equal(await outcome(accountsFor({ role: "ADMIN", grants: ["offres.tarifs"] }).acc.requirePermission("u1", "offres.tarifs")), "403:Réservé aux administrateurs.");
  // Les opérations financières sensibles restent réservées au Superadmin.
  assert.equal(await outcome(accountsFor({ role: "ADMIN" }).acc.requirePermission("u1", "payments.manage")), "403:Réservé aux administrateurs.");
  assert.equal(await outcome(accountsFor({ role: "SUPERADMIN" }).acc.requirePermission("u1", "payments.manage")), "ok");
});

test("paiements : chaque action demande la bonne permission (prix d'une offre = offres.tarifs, le reste = payments.manage)", async () => {
  const asked = [];
  const stop = new Error("STOP");
  const accounts = { requirePermission: async (_id, permission) => { asked.push(permission); throw stop; } };
  const payments = createPayments({ db: { query: async () => [], transaction: async (fn) => fn({ query: async () => [] }) } }, accounts, null);
  await assert.rejects(payments.setOffer("s1", "PREMIUM_7", { priceXof: 1000, active: true }), stop);
  await assert.rejects(payments.adminOffers("s1"), stop);
  await assert.rejects(payments.reconcile("s1"), stop);
  await assert.rejects(payments.markRefunded("s1", "pay1", "raison"), stop);
  assert.deepEqual(asked, ["offres.tarifs", "payments.manage", "payments.manage", "payments.manage"]);
});

test("owner.stats : Superadmin seulement, jamais délégable", async () => {
  assert.equal(await outcome(accountsFor({ role: "SUPERADMIN" }).acc.requirePermission("u1", "owner.stats")), "ok");
  assert.equal(await outcome(accountsFor({ role: "ADMIN" }).acc.requirePermission("u1", "owner.stats")), "403:Réservé aux administrateurs.");
  assert.equal(await outcome(accountsFor({ role: "ADMIN", grants: ["owner.stats"] }).acc.requirePermission("u1", "owner.stats")), "403:Réservé aux administrateurs.");
});

// Une faute de frappe dans un code ferait refuser tout le monde sans bruit : tous les codes utilisés doivent exister.
test("requirePermission : tous les codes utilisés dans server/ existent dans la matrice", () => {
  const files = [];
  const walk = (dir) => { for (const e of readdirSync(dir, { withFileTypes: true })) { const p = join(dir, e.name); if (e.isDirectory()) walk(p); else if (p.endsWith(".js")) files.push(p); } };
 walk(fileURLToPath(new URL("../server/", import.meta.url)));
  const used = new Map();
  for (const f of files) {
    if (f.endsWith("/services/accounts.js")) continue; // définition
    for (const call of readFileSync(f, "utf8").matchAll(/requirePermission\(([^)]*)\)/g)) {
      for (const [, code] of call[1].matchAll(/"([a-z_]+\.[a-z_]+)"/g)) used.set(code, f); // ignore les autres chaînes (ex. "AGENCE")
    }
  }
  assert.ok(used.size >= 6, "les codes migrés doivent être trouvés");
  for (const [code, file] of used) assert.ok(ALL_PERMISSIONS.includes(code), `code inconnu « ${code} » dans ${file}`);
});

// --- Branchement dans le service de confiance ---------------------------------------------------
test("confiance : chaque contrôle migré demande la bonne permission nommée", async () => {
  const asked = [];
  const stop = new Error("STOP");
  const accounts = {
    requireStaff: async () => {},
    requirePermission: async (_id, permission) => { asked.push(permission); throw stop; },
  };
  const db = { query: async (sql) => (/from ika_proofs p/.test(sql) ? [{ id: "p1", kind: "AGENCE", status: "PENDING" }] : []), transaction: async (fn) => fn({ query: async () => [] }) };
  const trust = createTrust({ db }, accounts);

  await assert.rejects(trust.revokeBadge("s1", { listingId: "l1", reason: "x" }), stop);
  await assert.rejects(trust.blacklistList("s1"), stop);
  await assert.rejects(trust.blacklistAdd("s1", { kind: "EMAIL", value: "a@b.c", reason: "x" }), stop);
  await assert.rejects(trust.blacklistRemove("s1", "b1"), stop);
  await assert.rejects(trust.decideProof("s1", "p1", { action: "APPROVE" }), stop);
  assert.deepEqual(asked, ["trust.badge_remove", "trust.blacklist", "trust.blacklist", "trust.blacklist", "trust.agency_badge"]);

  asked.length = 0;
  const dbDoc = { query: async (sql) => (/from ika_proofs p/.test(sql) ? [{ id: "p2", kind: "DOCUMENT", status: "PENDING" }] : []), transaction: async (fn) => fn({ query: async () => [] }) };
  await assert.rejects(createTrust({ db: dbDoc }, accounts).decideProof("s1", "p2", { action: "APPROVE" }), stop);
  assert.deepEqual(asked, ["trust.proof_review"], "un document simple reste au niveau modération");
});


test("confiance : les pièces Agence exigent trust.agency_badge, les pièces personnelles restent modérables", async () => {
  const asked = [];
  const forbidden = Object.assign(new Error("permission refusée"), { status: 403 });
  const accounts = {
    requirePermission: async (_id, permission) => { asked.push(permission); if (permission === "trust.agency_badge") throw forbidden; return {}; },
    audit: async () => {},
  };
  const queries = [];
  const db = { query: async (sql, args = []) => {
    queries.push({ sql, args });
    if (sql.includes("where p.id = $1")) return [{ kind: args[0] === "agency-proof" ? "AGENCE" : "DOCUMENT_FONCIER", file_type: "application/pdf", file_data: "", content: Buffer.from("pdf"), listing_id: null }];
    return [];
  } };
  const trust = createTrust({ db }, accounts);
  await trust.proofQueue("moderator");
  await trust.proofHistory("moderator");
  assert.equal(queries[0].args[0], false, "la file exclut les dossiers Agence");
  assert.equal(queries[1].args[1], false, "l'historique exclut les dossiers Agence");
  await assert.rejects(trust.viewProof("moderator", "agency-proof"), forbidden);
  const personal = await trust.viewProof("moderator", "personal-proof");
  assert.equal(personal.fileType, "application/pdf");
  assert.equal(personal.fileData, "data:application/pdf;base64,cGRm");
});
