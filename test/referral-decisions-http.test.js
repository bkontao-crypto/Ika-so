import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

register("./helpers/express-resolver.mjs", import.meta.url);
const { buildRoutes } = await import("../server/routes/index.js");
const { createReferrals } = await import("../server/services/referral.js");

function harness({ role = "SUPERADMIN", delegatedModules = [] } = {}) {
  const calls = { permissions: [], queries: [], transactions: 0, audits: [], notifications: [], events: 0 };
  const commission = {
    id: "commission-1", partner_id: "partner-1", partner_name: "Apporteur test",
    attribution_id: "attribution-1", activity: "AGENCY_FIRST_ORDER", source_type: "APPLICATION",
    amount: "5000", currency: "XOF", status: "PENDING", note: "",
    decided_at: null, created_at: new Date("2026-12-15T00:00:00Z"),
  };
  const dispute = {
    id: "dispute-1", partner_id: "partner-1", claim_event_id: null,
    commission_id: null, status: "OPEN",
  };
  const accounts = {
    async requirePermission(userId, permission) {
      calls.permissions.push({ userId, permission, role, delegatedModules });
      if (permission !== "economie.commissions" || role !== "SUPERADMIN") {
        throw Object.assign(new Error("Permission économique réservée au SUPERADMIN."), { status: 403 });
      }
      return { user_id: userId, staff_role: role, permission };
    },
  };
  const tx = {
    async query(sql, params = []) {
      calls.queries.push({ sql, params, transactional: true });
      if (sql.includes("select * from ika_referral_commissions")) return [commission];
      if (sql.startsWith("update ika_referral_commissions")) return [{ ...commission, status: params[1], note: params[3] }];
      if (sql.includes("select * from ika_referral_disputes")) return [dispute];
      if (sql.startsWith("update ika_referral_disputes")) return [{ ...dispute, status: params[1] }];
      if (sql.includes("insert into ika_referral_events")) { calls.events += 1; return []; }
      return [];
    },
  };
  const db = {
    async query(sql, params = []) {
      calls.queries.push({ sql, params, transactional: false });
      if (sql.includes("select user_id from ika_referral_partners")) return [{ user_id: "partner-user" }];
      return [];
    },
    async transaction(work) { calls.transactions += 1; return work(tx); },
  };
  const referrals = createReferrals({
    db, accounts,
    monetization: {},
    superadminSettings: {
      async get() { return { attributionDays: 30, rulesVersion: 1, rulesText: "Règles de test suffisamment longues." }; },
    },
    moderationAudit: { async log(...args) { calls.audits.push(args); } },
    notify: async (...args) => { calls.notifications.push(args); },
  });
  const fallback = new Proxy({}, { get: (_, key) => key === "then" ? undefined : async () => ({}) });
  const services = new Proxy({ referrals }, {
    get(target, key) { return key in target ? target[key] : fallback; },
  });
  const router = buildRoutes({
    services, config: {},
    limiter: { hit() {}, check() {}, record() {}, forget() {} },
    logger: { info() {}, warn() {}, error() {} },
    counters: { clientErrors: 0 },
    requireUser(req) {
      if (!req.user?.id) throw Object.assign(new Error("Connexion requise."), { status: 401 });
      return req.user.id;
    },
    setSession() {}, clearSession() {},
  });
  return { router, calls };
}

async function call(router, method, path, userId, body) {
  return router.call(method, path, {
    user: userId ? { id: userId, staff_role: "SUPERADMIN" } : undefined,
    body, query: {}, headers: {},
  });
}

test("HTTP apporteurs : USER, MODERATOR et ADMIN restent refusés sur les décisions de commissions et contestations", async () => {
  for (const role of ["USER", "MODERATOR", "ADMIN"]) {
    const h = harness({ role, delegatedModules: role === "ADMIN" ? ["payments"] : [] });
    const commission = await call(h.router, "POST", "/staff/economy/referral/commissions/commission-1/decision", "actor-1", {
      to: "VALIDATED", note: "Validation contrôlée",
    });
    const dispute = await call(h.router, "POST", "/staff/economy/referral/disputes/dispute-1/decision", "actor-1", {
      accept: false, note: "Décision de contestation contrôlée",
    });
    assert.equal(commission.error?.status ?? commission.status, 403, role + " ne peut pas décider une commission");
    assert.equal(dispute.error?.status ?? dispute.status, 403, role + " ne peut pas trancher une contestation");
    assert.equal(h.calls.transactions, 0, "aucune transaction ne doit commencer après le refus");
    assert.equal(h.calls.queries.length, 0, "aucune lecture/écriture SQL ne doit être déclenchée");
    assert.equal(h.calls.audits.length, 0);
    assert.equal(h.calls.notifications.length, 0);
    assert.deepEqual(h.calls.permissions.map((x) => x.permission), ["economie.commissions", "economie.commissions"]);
  }
});

test("HTTP apporteurs : SUPERADMIN peut décider une commission et trancher une contestation", async () => {
  const h = harness();
  const commission = await call(h.router, "POST", "/staff/economy/referral/commissions/commission-1/decision", "actor-1", {
    to: "VALIDATED", note: "Validation contrôlée",
  });
  const dispute = await call(h.router, "POST", "/staff/economy/referral/disputes/dispute-1/decision", "actor-1", {
    accept: false, note: "Décision de contestation contrôlée",
  });

  assert.equal(commission.error ?? undefined, undefined);
  assert.ok((commission.status ?? 200) < 400);
  assert.equal(dispute.error ?? undefined, undefined);
  assert.ok((dispute.status ?? 200) < 400);
  assert.equal(h.calls.transactions, 2);
  assert.equal(h.calls.events, 2);
  assert.equal(h.calls.audits.length, 2);
  assert.equal(h.calls.notifications.length, 1);
  assert.ok(h.calls.queries.filter((x) => x.transactional).length >= 4);
  assert.deepEqual(h.calls.permissions.map((x) => x.permission), ["economie.commissions", "economie.commissions"]);
});
