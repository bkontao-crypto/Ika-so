import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

register("./helpers/express-resolver.mjs", import.meta.url);
const { buildRoutes } = await import("../server/routes/index.js");
const { createStats } = await import("../server/services/stats.js");
const { can, NON_DELEGABLE } = await import("../server/lib/permissions.js");

function makeHarness(role) {
  const calls = { db: [], backup: 0, verify: 0, audit: [], transactions: [] };
  const accounts = {
    async requirePermission(userId, permission) {
      assert.equal(userId, "staff-1");
      if (!can(role, permission)) throw Object.assign(new Error("Permission refusée."), { status: 403 });
      return true;
    },
    async audit(...args) { calls.audit.push(args); },
  };
  const query = async (sql, params = []) => {
    calls.db.push({ sql, params });
    if (/select id, file_name from ika_backup_log/.test(sql)) return [{ id: "backup-1", file_name: "backup.dump" }];
    if (/update ika_incidents set resolved = true/.test(sql)) return [{ id: params[0] }];
    if (/insert into ika_incidents/.test(sql)) return [];
    return [];
  };
  const db = {
    query,
    async transaction(callback) {
      const tx = { query };
      calls.transactions.push(tx);
      return callback(tx);
    },
  };
  const backup = {
    async backup() { calls.backup += 1; return { fileName: "backup.dump", sizeBytes: 123, sha256: "a".repeat(64) }; },
    async verify() { calls.verify += 1; return { ok: true, reason: null }; },
  };
  const stats = createStats({ db, accounts, backup });
  const fallbackService = new Proxy({}, {
    get: (_, key) => key === "then" ? undefined : async () => ({}),
  });
  const services = new Proxy({
    accounts,
    stats,
    modules: { async assertOpen() {} },
    ownerDelegations: { async gate() { return false; }, async canAccess() { return role === "SUPERADMIN"; } },
  }, {
    get(target, key) { return key in target ? target[key] : fallbackService; },
  });
  const requireUser = (req) => {
    if (!req.user?.id) throw Object.assign(new Error("Connexion requise."), { status: 401 });
    return req.user.id;
  };
  const router = buildRoutes({
    services, config: {}, limiter: { hit() {}, check() {}, record() {}, forget() {} },
    logger: { info() {}, warn() {}, error() {} }, counters: { clientErrors: 0 },
    requireUser, setSession() {}, clearSession() {},
  });
  return { router, calls };
}

const backupRoutes = [
  ["POST", "/staff/owner/backup/auto"],
  ["GET", "/staff/owner/backups"],
  ["POST", "/staff/owner/backups/backup-1/verify"],
  ["POST", "/staff/owner/backups"],
];

test("owner.stats reste non délégable : ADMIN ne peut appeler aucune route de sauvegarde", async () => {
  assert.ok(NON_DELEGABLE.includes("owner.stats"));
  assert.equal(can("ADMIN", "owner.stats", ["owner.stats"]), false);
  const { router, calls } = makeHarness("ADMIN");
  for (const [method, path] of backupRoutes) {
    const out = await router.call(method, path, { user: { id: "staff-1", staff_role: "ADMIN" }, body: { note: "test" }, query: {} });
    assert.equal(out.error?.status ?? out.status, 403, `${method} ${path} doit être refusé à ADMIN`);
  }
  const incidentCheck = await router.call("POST", "/staff/owner/incidents/check", {
    user: { id: "staff-1", staff_role: "ADMIN" }, body: {}, query: {},
  });
  assert.equal(incidentCheck.error?.status ?? incidentCheck.status, 403, "POST /staff/owner/incidents/check doit être refusé à ADMIN");
  assert.equal(calls.db.length, 0, "aucune requête SQL ne doit partir après le refus");
  assert.equal(calls.backup, 0, "aucune sauvegarde ne doit démarrer après le refus");
  assert.equal(calls.verify, 0, "aucune vérification de fichier ne doit démarrer après le refus");
  assert.equal(calls.audit.length, 0, "aucun audit de réussite ne doit être écrit après le refus");
});

test("SUPERADMIN peut consulter, journaliser, vérifier et déclencher une sauvegarde", async () => {
  assert.equal(can("SUPERADMIN", "owner.stats"), true);
  const { router, calls } = makeHarness("SUPERADMIN");
  for (const [method, path] of backupRoutes) {
    const out = await router.call(method, path, { user: { id: "staff-1", staff_role: "SUPERADMIN" }, body: { note: "sauvegarde de test" }, query: {} });
    assert.equal(out.error ?? undefined, undefined, `${method} ${path} doit réussir pour SUPERADMIN`);
    assert.ok((out.status ?? 200) < 400, `${method} ${path} doit retourner un succès`);
  }
  const incidentCheck = await router.call("POST", "/staff/owner/incidents/check", {
    user: { id: "staff-1", staff_role: "SUPERADMIN" }, body: {}, query: {},
  });
  assert.equal(incidentCheck.error ?? undefined, undefined);
  assert.equal(incidentCheck.status, 200);
  assert.equal(calls.backup, 1, "la sauvegarde réelle simulée doit être appelée une fois");
  assert.equal(calls.verify, 1, "la vérification simulée doit être appelée une fois");
  assert.equal(calls.audit.length, 4, "les actions manuelles, y compris le contrôle des incidents, doivent être journalisées");
  assert.ok(calls.audit.every((args) => calls.transactions.includes(args.at(-1))), "chaque audit manuel doit utiliser la transaction de l'action");
  assert.equal(calls.audit.at(-1)[1], "INCIDENTS_CHECK_MANUAL");
  assert.equal(calls.db.length, 8, "les quatre parcours de sauvegarde et les trois lectures du contrôle des incidents atteignent le stockage");
  assert.equal(calls.transactions.length, 4, "sauvegarde manuelle, vérification, note et contrôle des incidents utilisent chacune une transaction");
});

test("owner.stats reste non délégable : ADMIN ne peut ni consulter ni journaliser une restauration", async () => {
  assert.ok(NON_DELEGABLE.includes("owner.stats"));
  const { router, calls } = makeHarness("ADMIN");
  for (const [method, path] of [
    ["GET", "/staff/owner/restores"],
    ["POST", "/staff/owner/restores"],
  ]) {
    const out = await router.call(method, path, {
      user: { id: "staff-1", staff_role: "ADMIN" },
      body: { backupId: "backup-1", note: "test" },
      query: {},
    });
    assert.equal(out.error?.status ?? out.status, 403, `${method} ${path} doit être refusé à ADMIN`);
  }
  assert.equal(calls.db.length, 0, "aucune requête SQL ne doit partir après le refus");
  assert.equal(calls.audit.length, 0, "aucun audit ne doit être écrit après le refus");
});

test("SUPERADMIN peut consulter le journal de restauration et enregistrer une opération", async () => {
  const { router, calls } = makeHarness("SUPERADMIN");
  const listed = await router.call("GET", "/staff/owner/restores", {
    user: { id: "staff-1", staff_role: "SUPERADMIN" }, body: {}, query: {},
  });
  assert.equal(listed.error ?? undefined, undefined);
  assert.equal(listed.status, 200);

  const logged = await router.call("POST", "/staff/owner/restores", {
    user: { id: "staff-1", staff_role: "SUPERADMIN" },
    body: { backupId: "backup-1", note: "restauration simulée / journalisation uniquement" },
    query: {},
  });
  assert.equal(logged.error ?? undefined, undefined);
  assert.equal(logged.status, 201);
  assert.equal(calls.db.length, 2, "lecture et insertion du journal uniquement");
  assert.equal(calls.audit.length, 1, "l'enregistrement doit être audité");
  assert.ok(calls.transactions.includes(calls.audit[0].at(-1)), "le journal de restauration et son audit doivent partager la transaction");
  assert.equal(calls.transactions.length, 1, "l'enregistrement de restauration utilise une transaction");
  assert.equal(calls.backup, 0, "aucune restauration ni opération de sauvegarde ne doit être déclenchée");
});


test("la résolution d'incident est refusée à ADMIN avant SQL", async () => {
  const { router, calls } = makeHarness("ADMIN");
  const out = await router.call("POST", "/staff/owner/incidents/incident-1/resolve", {
    user: { id: "staff-1", staff_role: "ADMIN" }, body: {}, query: {},
  });
  assert.equal(out.error?.status ?? out.status, 403);
  assert.equal(calls.db.length, 0, "aucune requête SQL ne doit partir après le refus");
  assert.equal(calls.audit.length, 0, "aucun audit ne doit être écrit après le refus");
});

test("SUPERADMIN résout un incident et l'audit utilise la transaction de résolution", async () => {
  const { router, calls } = makeHarness("SUPERADMIN");
  const out = await router.call("POST", "/staff/owner/incidents/incident-1/resolve", {
    user: { id: "staff-1", staff_role: "SUPERADMIN" }, body: {}, query: {},
  });
  assert.equal(out.error ?? undefined, undefined);
  assert.equal(out.status, 200);
  assert.equal(calls.audit.length, 1);
  assert.equal(calls.audit[0][1], "INCIDENT_RESOLVE");
  assert.equal(calls.audit[0][3], "incident-1");
  assert.ok(calls.transactions.includes(calls.audit[0].at(-1)));
});


test("la création d'incident est refusée à ADMIN avant SQL", async () => {
  const { router, calls } = makeHarness("ADMIN");
  const out = await router.call("POST", "/staff/owner/incidents", {
    user: { id: "staff-1", staff_role: "ADMIN" },
    body: { kind: "DB", severity: "CRITICAL", message: "test" },
    query: {},
  });
  assert.equal(out.error?.status ?? out.status, 403);
  assert.equal(calls.db.length, 0, "aucune insertion SQL après refus");
  assert.equal(calls.audit.length, 0, "aucun audit après refus");
});

test("SUPERADMIN crée un incident et l'audit utilise la transaction de création", async () => {
  const { router, calls } = makeHarness("SUPERADMIN");
  const out = await router.call("POST", "/staff/owner/incidents", {
    user: { id: "staff-1", staff_role: "SUPERADMIN" },
    body: { kind: "DB", severity: "CRITICAL", message: "incident de test" },
    query: {},
  });
  assert.equal(out.error ?? undefined, undefined);
  assert.equal(out.status, 201);
  assert.equal(calls.db.length, 1, "une insertion d'incident");
  assert.equal(calls.audit.length, 1);
  assert.equal(calls.audit[0][1], "INCIDENT_CREATE");
  assert.equal(calls.audit[0][3], out.body?.id ?? calls.audit[0][3]);
  assert.ok(calls.transactions.includes(calls.audit[0].at(-1)), "insertion et audit doivent partager la transaction");
});
