import test from "node:test";
import assert from "node:assert/strict";
import { createPayouts } from "../server/services/payouts.js";

function harness({ configured = false } = {}) {
  const settings = new Map();
  const audits = [];
  const writes = [];
  const db = {
    async query(sql, params = []) {
      if (sql.includes("select value from ika_superadmin_settings")) {
        const value = settings.get(params[0]);
        return value === undefined ? [] : [{ value }];
      }
      throw new Error("Requête non prévue dans le test : " + sql);
    },
    async transaction(fn) {
      const tx = {
        async query(sql, params = []) {
          if (sql.includes("select value from ika_superadmin_settings")) {
            const value = settings.get(params[0]);
            return value === undefined ? [] : [{ value }];
          }
          writes.push({ sql, params });
          if (sql.includes("insert into ika_superadmin_settings")) {
            settings.set("payout_provider", JSON.parse(params[0]));
            return [];
          }
          throw new Error("Écriture non prévue dans le test : " + sql);
        },
      };
      return fn(tx);
    },
  };
  const accounts = {
    async requirePermission(_id, permission) { assert.ok(["economie.retraits", "economie.modules"].includes(permission)); },
    async audit(...args) { audits.push(args); },
  };
  const calls = [];
  const provider = {
    configured,
    async createInvoice() { calls.push("create"); throw new Error("should not call"); },
    async submitInvoice() { calls.push("submit"); throw new Error("should not call"); },
    async checkStatus() { calls.push("check"); throw new Error("should not call"); },
  };
  return { payouts: createPayouts({ db, accounts, provider }), settings, audits, writes, calls };
}

test("PayDunya : configuration absente, l'interrupteur ne peut pas être ouvert", async () => {
  const h = harness();
  const state = await h.payouts.settings("staff");
  assert.equal(state.provider, false);
  assert.equal(state.providerConfigured, false);
  await assert.rejects(h.payouts.setProviderEnabled("boss", true, { confirm: true }), /pas configuré/);
  assert.equal(h.writes.length, 0);
});

test("PayDunya : l'interrupteur est une décision Superadmin confirmée et auditée", async () => {
  const h = harness({ configured: true });
  assert.deepEqual(await h.payouts.setProviderEnabled("boss", true, { confirm: true }), { provider: true });
  assert.deepEqual(h.settings.get("payout_provider"), { enabled: true });
  assert.equal(h.audits.length, 1);
  assert.equal(h.audits[0][1], "PAYOUT_PROVIDER_ENABLED");
  assert.equal((await h.payouts.settings("staff")).provider, true);
});

test("PayDunya : sans les interrupteurs généraux et fournisseur, aucun appel réseau", async () => {
  const h = harness({ configured: true });
  await assert.rejects(h.payouts.executeProvider("staff", "request-1", { confirm: true }), /pas ouverts/);
  assert.deepEqual(h.calls, []);
});
