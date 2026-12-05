import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import { createStats } from "../server/services/stats.js";
import { forbidden } from "../server/lib/errors.js";

register("./helpers/express-resolver.mjs", import.meta.url);
const { buildRoutes } = await import("../server/routes/index.js");

function setup() {
  const roles = {
    user: "USER",
    moderator: "MODERATOR",
    adminNone: "ADMIN",
    adminTrust: "ADMIN",
    adminAgencies: "ADMIN",
    adminUsers: "ADMIN",
    adminContentOnly: "ADMIN",
    adminPartners: "ADMIN",
    adminPartnersNoPermission: "ADMIN",
    super: "SUPERADMIN",
  };
  const delegations = {
    adminTrust: ["trust"],
    adminAgencies: ["agencies"],
    adminUsers: ["users"],
    adminPartners: ["partners"],
    adminPartnersNoPermission: ["partners"],
  };
  const accounts = {
    async requirePermission(userId, permission) {
      const role = roles[userId];
      if (role === "SUPERADMIN") return { staff_role: role };
      if (role === "ADMIN" && permission === "trust.agency_badge" && delegations[userId]?.includes("trust")) return { staff_role: role };
      if (role === "ADMIN" && permission === "contenu.gerer" && ["adminContentOnly", "adminPartners"].includes(userId)) return { staff_role: role };
      if (role === "MODERATOR" && permission === "moderation.review") return { staff_role: role };
      throw Object.assign(new Error("Permission refusée"), { status: 403 });
    },
  };
  const gate = async (userId, module) => roles[userId] === "SUPERADMIN" || (roles[userId] === "ADMIN" && delegations[userId]?.includes(module));
  const services = new Proxy({
    accounts,
    ownerDelegations: { gate, canAccess: gate },
    starBadge: {
      async viewDocument(userId) {
        await accounts.requirePermission(userId, "trust.agency_badge");
        return { ok: true };
      },
    },
    advertiserApplications: { async viewDocument() { return { ok: true }; } },
    trust: { async blacklistList() { return []; } },
    userCenter: { async directory() { return []; } },
    partners: Object.fromEntries(["listForStaff", "create", "update", "setStatus", "remove", "uploadLogo"].map((method) => [method, async (userId) => {
      await accounts.requirePermission(userId, "contenu.gerer");
      return { ok: true };
    }])),
  }, { get(target, key) { return target[key]; } });
  const router = buildRoutes({
    services, config: {}, limiter: { hit() {} },
    logger: { info() {}, warn() {}, error() {} }, counters: {},
    requireUser(req) {
      if (!req.user?.id) throw Object.assign(new Error("Connexion requise"), { status: 401 });
      return req.user.id;
    },
    setSession() {}, clearSession() {},
  });
  return { router, roles: Object.keys(roles) };
}

async function call(router, userId, method, path, body = {}) {
  return router.call(method, path, { user: { id: userId }, body, query: {}, headers: {} });
}
const statusOf = (out) => out.error?.status ?? out.status;

test("P0-19 : documents Agence et Star Badge respectent les délégations dédiées", async () => {
  const { router } = setup();
  for (const userId of ["user", "moderator", "adminNone"]) {
    assert.equal(statusOf(await call(router, userId, "GET", "/staff/star-badge-requests/sb1/documents/d1")), 403, userId);
    assert.equal(statusOf(await call(router, userId, "GET", "/staff/advertiser-applications/a1/documents/d1")), 403, userId);
  }
  assert.equal((await call(router, "adminTrust", "GET", "/staff/star-badge-requests/sb1/documents/d1")).status, 200);
  assert.equal((await call(router, "adminAgencies", "GET", "/staff/advertiser-applications/a1/documents/d1")).status, 200);
  assert.equal((await call(router, "super", "GET", "/staff/star-badge-requests/sb1/documents/d1")).status, 200);
  assert.equal((await call(router, "super", "GET", "/staff/advertiser-applications/a1/documents/d1")).status, 200);
});

test("P0-19 : blacklist et dossier utilisateurs sont limités aux modules explicitement délégués", async () => {
  const { router } = setup();
  for (const userId of ["user", "moderator", "adminNone"]) {
    assert.equal(statusOf(await call(router, userId, "GET", "/staff/blacklist")), 403, userId);
    assert.equal(statusOf(await call(router, userId, "GET", "/staff/owner/users")), 403, userId);
  }
  assert.equal((await call(router, "adminTrust", "GET", "/staff/blacklist")).status, 200);
  assert.equal(statusOf(await call(router, "adminTrust", "GET", "/staff/owner/users")), 403);
  assert.equal((await call(router, "adminUsers", "GET", "/staff/owner/users")).status, 200);
  assert.equal((await call(router, "super", "GET", "/staff/blacklist")).status, 200);
  assert.equal((await call(router, "super", "GET", "/staff/owner/users")).status, 200);
});

test("Partenaires : le module Owner et la permission métier sont tous deux obligatoires", async () => {
  const { router } = setup();
  const routes = [
    ["GET", "/staff/partners"],
    ["POST", "/staff/partners"],
    ["PUT", "/staff/partners/p1"],
    ["POST", "/staff/partners/p1/status"],
    ["POST", "/staff/partners/p1/delete"],
    ["POST", "/staff/partner-logo"],
  ];
  for (const [method, path] of routes) {
    for (const userId of ["user", "moderator", "adminNone", "adminContentOnly", "adminPartnersNoPermission"]) {
      assert.equal(statusOf(await call(router, userId, method, path)), 403, `${userId} ${method} ${path}`);
    }
    assert.equal(statusOf(await call(router, "adminPartners", method, path)), method === "POST" && path === "/staff/partners" || method === "POST" && path === "/staff/partner-logo" ? 201 : 200);
    assert.equal(statusOf(await call(router, "super", method, path)), method === "POST" && path === "/staff/partners" || method === "POST" && path === "/staff/partner-logo" ? 201 : 200);
  }
});


test("broadcastNotification refuse une cible inconnue au lieu de diffuser à ALL", async () => {
  const calls = [];
  const audits = [];
  const db = { async query(sql, params = []) { calls.push({ sql, params }); return []; } };
  const accounts = {
    async requirePermission(_id, permission) {
      assert.equal(permission, "owner.stats");
    },
    async audit(...args) { audits.push(args); },
  };
  const stats = createStats({ db, accounts });
  await assert.rejects(
    stats.broadcastNotification("root", { title: "Info", body: "Message", target: "ALLL" }),
    (error) => error.status === 400
  );
  assert.equal(calls.length, 0, "aucune sélection ou insertion ne doit être exécutée");
  assert.equal(audits.length, 0, "aucun succès ne doit être journalisé");
});

test("broadcastNotification refuse les appels sans permission owner.stats", async () => {
  const calls = [];
  const db = { async query(sql) { calls.push(sql); return []; } };
  const accounts = {
    async requirePermission() { throw forbidden("Permission refusée."); },
    async audit() { assert.fail("aucun audit ne doit être écrit"); },
  };
  const stats = createStats({ db, accounts });
  await assert.rejects(
    stats.broadcastNotification("intruder", { title: "Info", body: "Message", target: "ALL" }),
    (error) => error.status === 403
  );
  assert.equal(calls.length, 0);
});


test("broadcastNotification regroupe les insertions et l'audit dans la même transaction", async () => {
  const calls = [];
  let auditTx = null;
  const tx = {
    async query(sql, params = []) {
      calls.push({ sql, params });
      if (/^select user_id from ika_profiles/.test(sql)) {
        return [{ user_id: "u1" }, { user_id: "u2" }];
      }
      return [];
    },
  };
  const db = {
    async query() { assert.fail("la diffusion doit utiliser uniquement le client transactionnel"); },
    async transaction(fn) { return fn(tx); },
  };
  const accounts = {
    async requirePermission(_id, permission) { assert.equal(permission, "owner.stats"); },
    async audit(_id, action, targetId, detail, transaction) {
      assert.equal(action, "BROADCAST");
      auditTx = transaction;
      assert.match(detail, /2 destinataires/);
    },
  };
  const stats = createStats({ db, accounts });
  const result = await stats.broadcastNotification("root", {
    title: "Information", body: "Message", target: "AGENCIES",
  });
  assert.deepEqual(result, { sent: 2, target: "AGENCIES", title: "Information" });
  assert.equal(calls.length, 3, "une sélection et deux insertions");
  assert.match(calls[0].sql, /agency_name is not null/);
  assert.equal(auditTx, tx, "l'audit doit utiliser la même transaction que les notifications");
});

test("broadcastNotification annule la diffusion si une insertion échoue", async () => {
  let insertions = 0;
  let rolledBack = false;
  let auditCalled = false;
  const tx = {
    async query(sql) {
      if (/^select user_id from ika_profiles/.test(sql)) {
        return [{ user_id: "u1" }, { user_id: "u2" }, { user_id: "u3" }];
      }
      if (/^insert into ika_notifications/.test(sql)) {
        insertions++;
        if (insertions === 2) throw new Error("échec insertion");
      }
      return [];
    },
  };
  const db = {
    async query() { assert.fail("la diffusion doit rester dans la transaction"); },
    async transaction(fn) {
      try { return await fn(tx); }
      catch (error) { rolledBack = true; throw error; }
    },
  };
  const accounts = {
    async requirePermission() {},
    async audit() { auditCalled = true; },
  };
  const stats = createStats({ db, accounts });
  await assert.rejects(
    stats.broadcastNotification("root", { title: "Info", body: "Message", target: "ALL" }),
    /échec insertion/
  );
  assert.equal(rolledBack, true);
  assert.equal(insertions, 2);
  assert.equal(auditCalled, false, "aucun audit de succès si la diffusion est annulée");
});
