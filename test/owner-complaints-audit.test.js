import test from "node:test";
import assert from "node:assert/strict";
import { createStats } from "../server/services/stats.js";

const actions = [
  {
    name: "affectation",
    run: (stats) => stats.assignComplaint("staff-1", "report-1", "staff-2"),
    action: "COMPLAINT_ASSIGN",
    sql: /update ika_reports set assigned_to/,
  },
  {
    name: "commentaire d'équipe",
    run: (stats) => stats.addComplaintComment("staff-1", "report-1", "Réponse de test", true),
    action: "COMPLAINT_COMMENT",
    sql: /insert into ika_complaint_comments/,
  },
  {
    name: "clôture",
    run: (stats) => stats.closeComplaint("staff-1", "report-1"),
    action: "COMPLAINT_CLOSE",
    sql: /update ika_reports set status = 'CLOSED'/,
  },
  {
    name: "résolution",
    run: (stats) => stats.resolveComplaint("staff-1", "report-1", "Résolution de test"),
    action: "COMPLAINT_RESOLVE",
    sql: /update ika_reports set status = 'RESOLVED'/,
  },
];

function makeHarness({ failAudit = false } = {}) {
  const calls = { permission: [], transactions: [], writes: [], audits: [] };
  let committedWrites = 0;
  const db = {
    async transaction(callback) {
      let stagedWrites = 0;
      const tx = {
        async query(sql, params = []) {
          calls.writes.push({ sql, params, tx });
          stagedWrites += 1;
          if (sql.includes("insert into ika_complaint_comments")) return [];
          if (sql.includes("update ika_reports set assigned_to")) {
            return [{ id: "report-1", assigned_to: params[1], status: "IN_PROGRESS" }];
          }
          if (sql.includes("status = 'CLOSED'")) return [{ id: "report-1", status: "CLOSED" }];
          if (sql.includes("status = 'RESOLVED'")) return [{ id: "report-1", status: "RESOLVED" }];
          throw new Error("SQL inattendu dans le test : " + sql);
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
      calls.permission.push({ userId, permission });
      assert.equal(userId, "staff-1");
      assert.equal(permission, "moderation.review");
    },
    async audit(userId, action, target, detail, tx) {
      calls.audits.push({ userId, action, target, detail, tx });
      if (failAudit) throw new Error("audit indisponible");
    },
  };
  return {
    stats: createStats({ db, accounts }),
    calls,
    committedWrites: () => committedWrites,
  };
}

for (const action of actions) {
  test(action.name + " et son audit partagent une transaction", async () => {
    const h = makeHarness();
    await action.run(h.stats);
    assert.equal(h.calls.permission.length, 1);
    assert.equal(h.calls.writes.length, 1);
    assert.match(h.calls.writes[0].sql, action.sql);
    assert.equal(h.calls.audits.length, 1);
    assert.equal(h.calls.audits[0].action, action.action);
    assert.ok(h.calls.transactions.includes(h.calls.audits[0].tx));
    assert.equal(h.calls.writes[0].tx, h.calls.audits[0].tx);
    assert.equal(h.committedWrites(), 1);
  });

  test("un échec d'audit annule " + action.name, async () => {
    const h = makeHarness({ failAudit: true });
    await assert.rejects(action.run(h.stats), /audit indisponible/);
    assert.equal(h.calls.writes.length, 1);
    assert.equal(h.calls.audits.length, 1);
    assert.ok(h.calls.transactions.includes(h.calls.audits[0].tx));
    assert.equal(h.committedWrites(), 0);
  });
}
