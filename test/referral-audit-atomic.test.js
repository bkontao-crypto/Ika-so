import test from "node:test";
import assert from "node:assert/strict";
import { createReferrals } from "../server/services/referral.js";
import { createSuperadminSettings } from "../server/services/superadmin-settings.js";

function harness({ failAudit = true } = {}) {
  const calls = { transactions: 0, rollbacks: 0, dbQueries: [], txQueries: [], auditClient: null, setClient: null, notifications: [] };
  const tx = {
    async query(sql, params = []) {
      calls.txQueries.push({ sql, params });
      if (sql.includes("select currency, active from ika_countries")) return [{ currency: "XOF", active: true }];
      if (sql.includes("select * from ika_referral_rates")) return [];
      if (sql.includes("select * from ika_referral_partners")) {
        return [{ id: "partner-1", user_id: "partner-user", code: "CODE1234", status: "PENDING", full_name: "Partenaire test" }];
      }
      if (sql.startsWith("update ika_referral_partners")) {
        return [{ id: "partner-1", user_id: "partner-user", code: "CODE1234", status: "ACTIVE", full_name: "Partenaire test" }];
      }
      if (sql.includes("select * from ika_referral_commissions")) {
        return [{ id: "commission-1", partner_id: "partner-1", attribution_id: "attribution-1", activity: "OWNER_REFERRED", source_type: "APPLICATION", amount: "1000", currency: "XOF", status: "PENDING", note: "", created_at: new Date("2026-12-15T00:00:00Z") }];
      }
      if (sql.startsWith("update ika_referral_commissions")) {
        return [{ id: "commission-1", partner_id: "partner-1", attribution_id: "attribution-1", activity: "OWNER_REFERRED", source_type: "APPLICATION", amount: "1000", currency: "XOF", status: params[1], note: params[3], created_at: new Date("2026-12-15T00:00:00Z") }];
      }
      if (sql.includes("select * from ika_referral_disputes")) {
        return [{ id: "dispute-1", partner_id: "partner-1", claim_event_id: null, commission_id: null, status: "OPEN" }];
      }
      return [];
    },
  };
  const db = {
    async query(sql, params = []) { calls.dbQueries.push({ sql, params }); return []; },
    async transaction(work) {
      calls.transactions += 1;
      try { return await work(tx); }
      catch (error) { calls.rollbacks += 1; throw error; }
    },
  };
  const superadminSettings = {
    async get() { return { attributionDays: 30, rulesVersion: 1, rulesText: "Règlement de test suffisamment long." }; },
    async set(_actorId, _key, _value, options = {}) { calls.setClient = options.tx; return { key: "referral", value: _value }; },
  };
  const moderationAudit = {
    async log(_actorId, _entry, client) {
      calls.auditClient = client;
      if (failAudit) throw new Error("audit indisponible");
      return { id: "audit-1" };
    },
  };
  const referrals = createReferrals({
    db, accounts: { async requirePermission() { return { staff_role: "SUPERADMIN" }; } },
    monetization: {}, superadminSettings, moderationAudit,
    notify: async (...args) => { calls.notifications.push(args); },
    journal: { async sync() {} },
  });
  return { calls, referrals, tx };
}

const cases = [
  ["saveSettings", (r) => r.saveSettings("staff-1", { rulesText: "Règlement de test mis à jour et suffisamment long." })],
  ["saveRate", (r) => r.saveRate("staff-1", { activity: "OWNER_REFERRED", country: "ML", amount: 1000, active: true, confirm: true })],
  ["decidePartner", (r) => r.decidePartner("staff-1", "partner-1", { action: "APPROVE", note: "Validation test" })],
  ["decideCommission", (r) => r.decideCommission("staff-1", "commission-1", { to: "VALIDATED", note: "Validation test" })],
  ["decideDispute", (r) => r.decideDispute("staff-1", "dispute-1", { accept: false, note: "Décision de test motivée" })],
];

for (const [name, invoke] of cases) {
  test(`Apporteurs : ${name} annule sa transaction si l'audit échoue`, async () => {
    const h = harness({ failAudit: true });
    await assert.rejects(invoke(h.referrals), /audit indisponible/);
    assert.equal(h.calls.transactions, 1, "une transaction métier doit être ouverte");
    assert.equal(h.calls.rollbacks, 1, "l'échec de l'audit doit faire échouer la transaction");
    assert.equal(h.calls.auditClient, h.tx, "l'audit doit utiliser le client transactionnel");
    assert.equal(h.calls.dbQueries.length, 0, "aucune mutation métier ne doit être envoyée hors transaction");
    assert.deepEqual(h.calls.notifications, [], "aucune notification avant validation du commit");
    if (name === "saveSettings") assert.equal(h.calls.setClient, h.tx, "le réglage doit utiliser la transaction appelante");
  });
}

test("Réglages Superadmin : set réutilise le client transactionnel fourni sans ouvrir une transaction imbriquée", async () => {
  const calls = { transactions: 0, queries: [] };
  const tx = { async query(sql, params) { calls.queries.push({ sql, params }); return [{ key: "test", value: { enabled: true } }]; } };
  const db = {
    async query() { throw new Error("la requête doit utiliser le client transactionnel"); },
    async transaction(work) { calls.transactions += 1; return work(tx); },
  };
  const settings = createSuperadminSettings({ db });
  const result = await settings.set("staff-1", "test", { enabled: true }, { tx });
  assert.equal(result.key, "test");
  assert.equal(calls.transactions, 0);
  assert.equal(calls.queries.length, 1);
});
