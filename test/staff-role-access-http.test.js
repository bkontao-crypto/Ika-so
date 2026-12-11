import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

register("./helpers/express-resolver.mjs", import.meta.url);
const { buildRoutes } = await import("../server/routes/index.js");
const { createModeration } = await import("../server/services/moderation.js");

function harness({ actorRole = "SUPERADMIN", actorSlot = "PRINCIPAL", targetRole = "USER", targetSlot = null, activeSlots = 1, occupiedSlots = 1 } = {}) {
  const calls = { queries: [], transactions: 0, audits: [], moderationAudits: [] };
  const actor = { staff_role: actorRole, account_status: "ACTIVE", superadmin_slot: actorSlot };
  const target = { staff_role: targetRole, superadmin_slot: targetSlot };
  const tx = {
    async query(sql, params = []) {
      calls.queries.push({ sql, params });
      if (sql.includes("select staff_role, account_status, superadmin_slot from ika_profiles where user_id = $1")) return [actor];
      if (sql.includes("select staff_role, superadmin_slot from ika_profiles where user_id = $1")) return [target];
      if (sql.includes("select count(*)::int as n from ika_profiles where staff_role = 'SUPERADMIN'")) return [{ n: activeSlots }];
      if (sql.includes("select user_id, superadmin_slot from ika_profiles where staff_role = 'SUPERADMIN'")) {
        return [{ user_id: "actor-1", superadmin_slot: "PRINCIPAL" }, ...(occupiedSlots > 1 ? [{ user_id: "other-super", superadmin_slot: "SECONDARY" }] : [])];
      }
      if (sql.startsWith("update ika_profiles set staff_role")) return [{ user_id: "target-1" }];
      return [];
    },
  };
  const db = {
    async query(sql, params = []) { calls.queries.push({ sql, params, outsideTransaction: true }); return []; },
    async transaction(fn) { calls.transactions += 1; return fn(tx); },
  };
  const accounts = {
    async requireStaff(userId, minimum) {
      assert.equal(userId, "actor-1");
      if (minimum === "SUPERADMIN" && actorRole !== "SUPERADMIN") {
        throw Object.assign(new Error("Rang insuffisant."), { status: 403 });
      }
      return { user_id: userId, staff_role: actorRole, account_status: "ACTIVE" };
    },
    async audit(...args) { calls.audits.push(args); },
  };
  const moderationAudit = { async log(...args) { calls.moderationAudits.push(args); } };
  const moderation = createModeration({ db }, accounts, {}, moderationAudit);
  const fallback = new Proxy({}, { get: (_, key) => key === "then" ? undefined : async () => ({}) });
  const services = new Proxy({ moderation }, { get(target, key) { return key in target ? target[key] : fallback; } });
  const router = buildRoutes({
    services, config: {}, limiter: { hit() {}, check() {}, record() {}, forget() {} },
    logger: { info() {}, warn() {}, error() {} }, counters: { clientErrors: 0 },
    requireUser(req) {
      if (!req.user?.id) throw Object.assign(new Error("Connexion requise."), { status: 401 });
      return req.user.id;
    },
    setSession() {}, clearSession() {},
  });
  return { router, calls };
}

async function call(router, actorId = "actor-1", targetId = "target-1", role = "USER") {
  return router.call("POST", `/staff/accounts/${targetId}/role`, {
    user: actorId ? { id: actorId, staff_role: "SUPERADMIN" } : undefined,
    body: { role }, query: {}, headers: {},
  });
}

test("HTTP rôle staff : ADMIN et MODERATOR sont refusés par le vrai service avant toute transaction", async () => {
  for (const actorRole of ["ADMIN", "MODERATOR"]) {
    const h = harness({ actorRole });
    const out = await h.router.call("POST", "/staff/accounts/target-1/role", {
      user: { id: "actor-1", staff_role: actorRole }, body: { role: "USER" }, query: {}, headers: {},
    });
    assert.equal(out.error?.status ?? out.status, 403, actorRole + " doit être refusé");
    assert.equal(h.calls.transactions, 0, "aucune transaction après refus");
    assert.equal(h.calls.audits.length, 0);
    assert.equal(h.calls.moderationAudits.length, 0);
  }
});

test("HTTP rôle staff : SUPERADMIN titulaire peut modifier un autre compte et journalise dans la transaction", async () => {
  const h = harness();
  const out = await call(h.router);
  assert.equal(out.error ?? undefined, undefined);
  assert.ok((out.status ?? 200) < 400);
  assert.equal(h.calls.transactions, 1);
  assert.ok(h.calls.queries.some((x) => x.sql.includes("pg_advisory_xact_lock(727003)")));
  assert.ok(h.calls.queries.some((x) => x.sql.startsWith("update ika_profiles set staff_role")));
  assert.equal(h.calls.audits.length, 1);
  assert.equal(h.calls.moderationAudits.length, 1);
});

test("HTTP rôle staff : auto-modification interdite avant transaction et aucun emplacement Superadmin supplémentaire", async () => {
  const self = harness();
  const selfOut = await call(self.router, "actor-1", "actor-1", "USER");
  assert.equal(selfOut.error?.status ?? selfOut.status, 403);
  assert.equal(self.calls.transactions, 0);

  const full = harness({ targetRole: "USER" });
  // Deux emplacements occupés : PRINCIPAL et SECONDARY.
  full.calls.queries.push({ fixture: "deux emplacements occupés" });
  const tx = full.router;
  const out = await call(tx, "actor-1", "target-1", "SUPERADMIN");
  // La fixture retourne déjà le titulaire actuel et l'acteur ; le service doit refuser un troisième slot.
  assert.equal(out.error?.status ?? out.status, 403);
  assert.equal(full.calls.audits.length, 0);
});
