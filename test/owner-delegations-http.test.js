import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

register("./helpers/express-resolver.mjs", import.meta.url);
const { buildRoutes } = await import("../server/routes/index.js");
const { createOwnerDelegations } = await import("../server/services/owner-delegations.js");

function harness(actorRole = "SUPERADMIN") {
  const calls = { queries: [], staffChecks: [] };
  const roles = { user: "USER", moderator: "MODERATOR", admin: "ADMIN", super: "SUPERADMIN" };
  const db = {
    async query(sql, params = []) {
      calls.queries.push({ sql, params });
      if (sql.includes("select d.user_id")) return [{ user_id: "admin", module: "moderation", name: "Admin test" }];
      return [];
    },
  };
  const accounts = {
    async requireStaff(userId, minimum) {
      calls.staffChecks.push({ userId, minimum });
      const role = roles[userId] ?? actorRole;
      if (role !== "SUPERADMIN") throw Object.assign(new Error("Rang insuffisant."), { status: 403 });
      return { user_id: userId, staff_role: role, account_status: "ACTIVE" };
    },
  };
  const ownerDelegations = createOwnerDelegations({ db, accounts });
  const fallback = new Proxy({}, {
    get: (_, key) => key === "then" ? undefined : async () => ({}),
  });
  const services = new Proxy({ ownerDelegations }, {
    get(target, key) { return key in target ? target[key] : fallback; },
  });
  const router = buildRoutes({
    services,
    config: {},
    limiter: { hit() {}, check() {}, record() {}, forget() {} },
    logger: { info() {}, warn() {}, error() {} },
    counters: { clientErrors: 0 },
    requireUser(req) {
      if (!req.user?.id) throw Object.assign(new Error("Connexion requise."), { status: 401 });
      return req.user.id;
    },
    setSession() {},
    clearSession() {},
  });
  return { router, calls };
}

async function call(router, method, path, userId, body = {}) {
  return router.call(method, path, {
    user: { id: userId, staff_role: userId === "super" ? "SUPERADMIN" : "ADMIN" },
    body,
    query: {},
    headers: {},
  });
}

test("HTTP délégations Owner : USER, MODERATOR et ADMIN ne peuvent ni consulter, ni attribuer, ni retirer une délégation", async () => {
  for (const userId of ["user", "moderator", "admin"]) {
    const h = harness();
    for (const [method, path, body] of [
      ["GET", "/staff/owner/delegations", {}],
      ["POST", "/staff/owner/delegations", { userId: "target-1", module: "moderation" }],
      ["POST", "/staff/owner/delegations/revoke", { userId: "target-1", module: "moderation" }],
    ]) {
      const out = await call(h.router, method, path, userId, body);
      assert.equal(out.error?.status ?? out.status, 403, userId + " doit être refusé sur " + method + " " + path);
    }
    assert.equal(h.calls.queries.length, 0, "aucune lecture ou écriture SQL après refus");
  }
});

test("HTTP délégations Owner : SUPERADMIN peut consulter, attribuer un module autorisé et retirer la délégation", async () => {
  const h = harness();
  const listed = await call(h.router, "GET", "/staff/owner/delegations", "super");
  assert.equal(listed.status, 200);
  assert.deepEqual(listed.body, [{ user_id: "admin", module: "moderation", name: "Admin test" }]);

  const granted = await call(h.router, "POST", "/staff/owner/delegations", "super", {
    userId: "admin",
    module: "moderation",
  });
  assert.equal(granted.status, 200);
  assert.ok(h.calls.queries.some((q) => q.sql.includes("insert into ika_owner_delegations") &&
    q.params[0] === "admin" && q.params[1] === "moderation" && q.params[2] === "super"));

  const revoked = await call(h.router, "POST", "/staff/owner/delegations/revoke", "super", {
    userId: "admin",
    module: "moderation",
  });
  assert.equal(revoked.status, 200);
  assert.ok(h.calls.queries.some((q) => q.sql.startsWith("delete from ika_owner_delegations") &&
    q.params[0] === "admin" && q.params[1] === "moderation"));
});

test("HTTP délégations Owner : un module non délégable est rejeté sans écriture", async () => {
  const h = harness();
  const out = await call(h.router, "POST", "/staff/owner/delegations", "super", {
    userId: "admin",
    module: "owner.stats",
  });
  assert.equal(out.error?.status ?? out.status, 400);
  assert.equal(h.calls.queries.length, 0, "aucune insertion pour un module non délégable");
});
