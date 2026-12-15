import test from "node:test";
import assert from "node:assert/strict";
import { createHomeForms } from "../server/services/home-forms.js";

const actions = [
  {
    name: "traitement",
    run: (forms) => forms.handle("staff-1", "message-1"),
    sql: /update ika_home_form_messages/,
    audit: "HOME_FORM_HANDLED",
  },
  {
    name: "suppression",
    run: (forms) => forms.remove("staff-1", "message-1"),
    sql: /delete from ika_home_form_messages/,
    audit: "HOME_FORM_DELETED",
  },
];

function makeHarness({ failAudit = false } = {}) {
  const calls = { permissions: [], transactions: [], writes: [], audits: [] };
  let committedWrites = 0;
  const db = {
    async transaction(callback) {
      let stagedWrites = 0;
      const tx = {
        async query(sql, params = []) {
          calls.writes.push({ sql, params, tx });
          stagedWrites += 1;
          return [{ id: params[0] }];
        },
      };
      calls.transactions.push(tx);
      const result = await callback(tx);
      committedWrites += stagedWrites;
      return result;
    },
  };
  const accounts = {
    async requirePermission(userId, permission) {
      calls.permissions.push({ userId, permission });
    },
    async audit(userId, action, target, detail, tx) {
      calls.audits.push({ userId, action, target, detail, tx });
      if (failAudit) throw new Error("audit indisponible");
    },
  };
  return {
    forms: createHomeForms({ db, accounts, siteHeader: {} }),
    calls,
    committedWrites: () => committedWrites,
  };
}

for (const action of actions) {
  test(action.name + " et son audit partagent une transaction", async () => {
    const h = makeHarness();
    assert.deepEqual(await action.run(h.forms), { ok: true });
    assert.deepEqual(h.calls.permissions, [{ userId: "staff-1", permission: "contenu.gerer" }]);
    assert.equal(h.calls.writes.length, 1);
    assert.match(h.calls.writes[0].sql, action.sql);
    assert.equal(h.calls.audits.length, 1);
    assert.equal(h.calls.audits[0].action, action.audit);
    assert.equal(h.calls.audits[0].tx, h.calls.writes[0].tx);
    assert.ok(h.calls.transactions.includes(h.calls.audits[0].tx));
    assert.equal(h.committedWrites(), 1);
  });

  test("un échec d'audit annule " + action.name, async () => {
    const h = makeHarness({ failAudit: true });
    await assert.rejects(action.run(h.forms), /audit indisponible/);
    assert.equal(h.calls.writes.length, 1);
    assert.equal(h.calls.audits.length, 1);
    assert.equal(h.calls.audits[0].tx, h.calls.writes[0].tx);
    assert.equal(h.committedWrites(), 0);
  });
}
