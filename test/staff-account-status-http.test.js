import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import { can } from "../server/lib/permissions.js";

register("./helpers/express-resolver.mjs", import.meta.url);
const { buildRoutes } = await import("../server/routes/index.js");
const { createModeration } = await import("../server/services/moderation.js");

function harness({ actorRole = "USER", actorStatus = "ACTIVE", modules = [], targetRole = "USER" } = {}) {
  const calls = { db: [], tx: [], audits: [], moderationAudits: [], transactions: 0 };
  const accounts = {
    async requirePermission(userId, permission) {
      assert.equal(userId, "actor-1");
      if (actorStatus === "BANNED" || actorStatus === "RESTRICTED") {
        throw Object.assign(new Error("Compte sanctionné : droits staff suspendus."), { status: 403 });
      }
      if (!can(actorRole, permission)) throw Object.assign(new Error("Permission refusée."), { status: 403 });
      return { user_id: userId, staff_role: actorRole, account_status: actorStatus };
    },
    async audit(...args) { calls.audits.push(args); calls.tx.push({ kind: "audit", args }); },
  };
  const tx = {
    async query(sql, params = []) {
      calls.tx.push({ kind: "sql", sql, params });
      return [];
    },
  };
  const db = {
    async query(sql, params = []) {
      calls.db.push({ sql, params });
      if (sql.includes("select staff_role from ika_profiles where user_id = $1")) return [{ staff_role: targetRole }];
      return [];
    },
    async transaction(fn) {
      calls.transactions += 1;
      return fn(tx);
    },
  };
  const moderationAudit = {
    async log(...args) { calls.moderationAudits.push(args); calls.tx.push({ kind: "moderation-audit", args }); },
  };
  const moderation = createModeration({ db }, accounts, {}, moderationAudit);
  const fallback = new Proxy({}, { get: (_, key) => key === "then" ? undefined : async () => ({}) });
  const services = new Proxy({
    accounts,
    moderation,
    ownerDelegations: {
      async gate(userId, module) {
        assert.equal(userId, "actor-1");
        return actorRole === "SUPERADMIN" || modules.includes(module);
      },
    },
  }, { get(target, key) { return key in target ? target[key] : fallback; } });
  const router = buildRoutes({
    services, config: {}, limiter: { hit() {}, check() {}, record() {}, forget() {} },
    logger: { info() {}, warn() {}, error() {} }, counters: {},
    requireUser(req) {
      if (!req.user?.id) throw Object.assign(new Error("Connexion requise."), { status: 401 });
      return req.user.id;
    },
    setSession() {}, clearSession() {},
  });
  return { router, calls };
}

async function setStatus(h, targetId = "target-1", status = "RESTRICTED") {
  return h.router.call("POST", `/staff/accounts/${targetId}/status`, {
    user: { id: "actor-1", staff_role: "SUPERADMIN" },
    body: { status, reason: "Contrôle de sécurité" },
    query: {}, headers: {},
  });
}
const statusOf = (out) => out.error?.status ?? out.status;

test("sanction HTTP : USER et ADMIN sans délégation moderation sont refusés avant tout accès SQL", async () => {
  for (const options of [{ actorRole: "USER" }, { actorRole: "ADMIN" }]) {
    const h = harness(options);
    const out = await setStatus(h);
    assert.equal(statusOf(out), 403);
    assert.equal(h.calls.db.length, 0);
    assert.equal(h.calls.transactions, 0);
    assert.equal(h.calls.audits.length, 0);
  }
});

test("sanction HTTP : MODERATOR délégué peut restreindre un USER, mais pas le bannir", async () => {
  const allowed = harness({ actorRole: "MODERATOR", modules: ["moderation"], targetRole: "USER" });
  const out = await setStatus(allowed, "target-1", "RESTRICTED");
  assert.equal(statusOf(out), 200);
  assert.equal(allowed.calls.transactions, 1);
  assert.ok(allowed.calls.tx.some(x => x.kind === "sql" && /update ika_profiles set account_status/.test(x.sql)));
  assert.equal(allowed.calls.audits.length, 1);
  assert.equal(allowed.calls.moderationAudits.length, 1);

  const denied = harness({ actorRole: "MODERATOR", modules: ["moderation"], targetRole: "USER" });
  const ban = await setStatus(denied, "target-1", "BANNED");
  assert.equal(statusOf(ban), 403);
  assert.equal(denied.calls.transactions, 0);
  assert.equal(denied.calls.audits.length, 0);
});

test("sanction HTTP : ADMIN délégué peut bannir un USER avec retrait des annonces, fermeture des sessions et deux audits transactionnels", async () => {
  const h = harness({ actorRole: "ADMIN", modules: ["moderation"], targetRole: "USER" });
  const out = await setStatus(h, "target-1", "BANNED");
  assert.equal(statusOf(out), 200);
  assert.equal(h.calls.transactions, 1);
  assert.ok(h.calls.tx.some(x => x.kind === "sql" && /update ika_profiles set account_status/.test(x.sql)));
  assert.ok(h.calls.tx.some(x => x.kind === "sql" && /update ika_listings/.test(x.sql) && /visibility = 'HIDDEN'/.test(x.sql)));
  assert.ok(h.calls.tx.some(x => x.kind === "sql" && /delete from ika_sessions/.test(x.sql)));
  assert.equal(h.calls.audits.length, 1);
  assert.equal(h.calls.moderationAudits.length, 1);
  assert.equal(h.calls.tx.filter(x => x.kind === "audit" || x.kind === "moderation-audit").length, 2);
});

test("sanction HTTP : auto-sanction et cible de rang égal sont refusées sans transaction", async () => {
  const self = harness({ actorRole: "ADMIN", modules: ["moderation"], targetRole: "ADMIN" });
  const selfOut = await setStatus(self, "actor-1", "BANNED");
  assert.equal(statusOf(selfOut), 403);
  assert.equal(self.calls.transactions, 0);

  const equal = harness({ actorRole: "MODERATOR", modules: ["moderation"], targetRole: "MODERATOR" });
  const equalOut = await setStatus(equal, "target-1", "RESTRICTED");
  assert.equal(statusOf(equalOut), 403);
  assert.equal(equal.calls.transactions, 0);
});


test("sanction HTTP : un personnel restreint ou banni ne peut pas utiliser ses droits staff", async () => {
  for (const actorStatus of ["RESTRICTED", "BANNED"]) {
    const h = harness({ actorRole: "ADMIN", actorStatus, modules: ["moderation"], targetRole: "USER" });
    const out = await setStatus(h, "target-1", "RESTRICTED");
    assert.equal(statusOf(out), 403, actorStatus + " doit suspendre les droits staff");
    assert.equal(h.calls.db.length, 0, "aucune requête SQL ne doit être exécutée après le refus");
    assert.equal(h.calls.transactions, 0, "aucune transaction ne doit commencer après le refus");
    assert.equal(h.calls.audits.length, 0);
    assert.equal(h.calls.moderationAudits.length, 0);
  }
});
