import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import { createPermissionGrants } from "../server/services/permission-grants.js";

register("./helpers/express-resolver.mjs", import.meta.url);
const { buildRoutes } = await import("../server/routes/index.js");

function harness() {
  const calls = { queries: [], transactions: 0, audits: [] };
  const db = {
    async query(sql, params = []) {
      calls.queries.push({ sql, params });
      if (sql.includes("select code, label from ika_permissions")) {
        return [{ code: "trust.blacklist", label: "Gestion de la liste noire" }];
      }
      if (sql.includes("select g.user_id, u.name")) {
        return [{
          user_id: "moderator-1",
          name: "Modérateur test",
          staff_role: "MODERATOR",
          permission_code: "trust.blacklist",
          reason: "Revue de confiance",
          granted_by: "super",
          granted_at: "2026-12-16T00:00:00.000Z",
          expires_at: null,
        }];
      }
      if (sql.includes("select staff_role from ika_profiles")) {
        return [{ staff_role: "MODERATOR" }];
      }
      return [];
    },
    async transaction(work) {
      calls.transactions += 1;
      return work({
        async query(sql, params = []) {
          calls.queries.push({ sql, params, transaction: true });
          if (sql.includes("delete from ika_user_permissions")) return [{ user_id: params[0] }];
          return [];
        },
      });
    },
  };
  const accounts = {
    async requirePermission(userId, permission) {
      assert.equal(permission, "permissions.grant");
      if (userId !== "super") {
        throw Object.assign(new Error("Permission refusée."), { status: 403 });
      }
      return { staff_role: "SUPERADMIN" };
    },
    async audit(actorId, action, _target, note, tx) {
      calls.audits.push({ actorId, action, note, transactional: Boolean(tx) });
      await tx.query(
        "insert into ika_audit (id, actor_id, action, listing_id, note) values ($1, $2, $3, $4, $5)",
        ["audit-test", actorId, action, null, note],
      );
    },
  };
  const permissionGrants = createPermissionGrants({ db, accounts });
  const fallback = new Proxy({}, {
    get: (_, key) => key === "then" ? undefined : async () => ({}),
  });
  const services = new Proxy({ permissionGrants }, {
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
    user: { id: userId },
    body,
    query: {},
    headers: {},
  });
}
const statusOf = (out) => out.error?.status ?? out.status;

test("HTTP permissions individuelles : USER, MODERATOR et ADMIN sont refusés avant toute requête SQL", async () => {
  for (const userId of ["user", "moderator", "admin"]) {
    const h = harness();
    for (const [method, path, body] of [
      ["GET", "/staff/permissions", {}],
      ["POST", "/staff/permissions/grant", { userId: "moderator-1", permission: "trust.blacklist", reason: "Test" }],
      ["POST", "/staff/permissions/revoke", { userId: "moderator-1", permission: "trust.blacklist" }],
    ]) {
      const out = await call(h.router, method, path, userId, body);
      assert.equal(statusOf(out), 403, `${userId} doit être refusé sur ${method} ${path}`);
    }
    assert.equal(h.calls.queries.length, 0, "aucune requête SQL après refus");
    assert.equal(h.calls.transactions, 0, "aucune transaction après refus");
  }
});

test("HTTP permissions individuelles : SUPERADMIN consulte, accorde et retire avec audit transactionnel", async () => {
  const h = harness();
  const listed = await call(h.router, "GET", "/staff/permissions", "super");
  assert.equal(listed.status, 200);
  assert.deepEqual(listed.body.grantable, [
    { code: "trust.blacklist", label: "Gestion de la liste noire" },
  ]);
  assert.equal(listed.body.grants[0].userId, "moderator-1");
  assert.equal(listed.body.grants[0].permission, "trust.blacklist");

  const granted = await call(h.router, "POST", "/staff/permissions/grant", "super", {
    userId: "moderator-1",
    permission: "trust.blacklist",
    reason: "Revue de confiance",
    days: 30,
  });
  assert.equal(granted.status, 200);
  assert.ok(h.calls.queries.some((q) =>
    q.sql.includes("insert into ika_user_permissions") &&
    q.params[0] === "moderator-1" &&
    q.params[1] === "trust.blacklist" &&
    q.params[2] === "super" &&
    q.params[4] === 30
  ));

  const revoked = await call(h.router, "POST", "/staff/permissions/revoke", "super", {
    userId: "moderator-1",
    permission: "trust.blacklist",
  });
  assert.equal(revoked.status, 200);
  assert.ok(h.calls.queries.some((q) =>
    q.sql.includes("delete from ika_user_permissions") &&
    q.params[0] === "moderator-1" &&
    q.params[1] === "trust.blacklist"
  ));
  assert.deepEqual(h.calls.audits.map((a) => a.action), [
    "PERMISSION_GRANT",
    "PERMISSION_REVOKE",
  ]);
  assert.ok(h.calls.audits.every((a) => a.actorId === "super" && a.transactional));
  assert.equal(h.calls.transactions, 2, "octroi et retrait utilisent chacun une transaction");
});

test("HTTP permissions individuelles : une permission non délégable est refusée sans transaction", async () => {
  const h = harness();
  const out = await call(h.router, "POST", "/staff/permissions/grant", "super", {
    userId: "moderator-1",
    permission: "owner.stats",
    reason: "Test",
  });
  assert.equal(statusOf(out), 400);
  assert.equal(h.calls.transactions, 0);
  assert.equal(h.calls.audits.length, 0);
});
