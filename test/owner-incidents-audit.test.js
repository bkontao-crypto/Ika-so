import test from "node:test";
import assert from "node:assert/strict";
import { createStats } from "../server/services/stats.js";

function makeHarness({ existingIncident = false, failAudit = false } = {}) {
  const calls = { permission: [], queries: [], transactions: [], audits: [] };
  const query = async (sql, params = []) => {
    calls.queries.push({ sql, params });
    if (sql === "select 1 as ok") return [{ ok: 1 }];
    if (sql.includes("from ika_payments where status = 'PENDING'")) return [{ n: 6 }];
    if (sql.includes("from ika_reports where status = 'OPEN'")) return [{ n: 0 }];
    if (sql.includes("select id from ika_incidents")) return existingIncident ? [{ id: "existing-incident" }] : [];
    if (sql.includes("insert into ika_incidents")) return [{ id: params[0] }];
    return [];
  };
  const db = {
    query,
    async transaction(callback) {
      const tx = { query };
      calls.transactions.push(tx);
      return callback(tx);
    },
  };
  const accounts = {
    async requirePermission(userId, permission) {
      calls.permission.push({ userId, permission });
      assert.equal(userId, "owner-1");
      assert.equal(permission, "owner.stats");
    },
    async audit(...args) {
      calls.audits.push(args);
      if (failAudit) throw new Error("audit indisponible");
    },
  };
  return { stats: createStats({ db, accounts }), calls };
}

test("le contrôle manuel journalise le nombre réel d'incidents créés dans la même transaction", async () => {
  const { stats, calls } = makeHarness();
  const result = await stats.autoCheckIncidentsNow("owner-1");
  assert.deepEqual(result, { checked: true, created: 1 });
  assert.equal(calls.permission.length, 1);
  assert.equal(calls.audits.length, 1);
  assert.equal(calls.audits[0][1], "INCIDENTS_CHECK_MANUAL");
  assert.equal(calls.audits[0][3], "1");
  assert.ok(calls.transactions.includes(calls.audits[0].at(-1)));
  assert.ok(calls.queries.some(({ sql }) => sql.includes("returning id")));
});

test("un incident déjà ouvert ne compte pas comme nouvel incident", async () => {
  const { stats, calls } = makeHarness({ existingIncident: true });
  const result = await stats.autoCheckIncidentsNow("owner-1");
  assert.deepEqual(result, { checked: true, created: 0 });
  assert.equal(calls.audits[0][3], "0");
});

test("un échec d'audit fait échouer le contrôle manuel dans sa transaction", async () => {
  const { stats, calls } = makeHarness({ failAudit: true });
  await assert.rejects(stats.autoCheckIncidentsNow("owner-1"), /audit indisponible/);
  assert.equal(calls.audits.length, 1);
  assert.ok(calls.transactions.includes(calls.audits[0].at(-1)));
});

test("le scheduler conserve le contrôle automatique sans audit utilisateur", async () => {
  const { stats, calls } = makeHarness();
  const result = await stats.autoCheckIncidents();
  assert.deepEqual(result, { checked: true, created: 1 });
  assert.equal(calls.permission.length, 0);
  assert.equal(calls.audits.length, 0);
});


function makeResolutionHarness({ initiallyResolved = false, failAudit = false } = {}) {
  const calls = { permission: [], audits: [], transactions: [] };
  let resolved = initiallyResolved;
  const db = {
    async transaction(callback) {
      let stagedResolved = resolved;
      const tx = {
        async query(sql, params = []) {
          assert.match(sql, /update ika_incidents set resolved = true/);
          assert.deepEqual(params, ["incident-42"]);
          if (stagedResolved) return [];
          stagedResolved = true;
          return [{ id: "incident-42" }];
        },
      };
      calls.transactions.push(tx);
      const result = await callback(tx);
      resolved = stagedResolved;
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
    isResolved: () => resolved,
  };
}

test("la résolution d'un incident et son audit partagent une transaction", async () => {
  const h = makeResolutionHarness();
  assert.deepEqual(await h.stats.resolveIncident("staff-1", "incident-42"), {
    id: "incident-42", resolved: true,
  });
  assert.equal(h.isResolved(), true);
  assert.equal(h.calls.audits.length, 1);
  assert.equal(h.calls.audits[0].action, "INCIDENT_RESOLVE");
  assert.equal(h.calls.audits[0].detail, "incident-42");
  assert.ok(h.calls.transactions.includes(h.calls.audits[0].tx));
});

test("un échec d'audit annule aussi la résolution de l'incident", async () => {
  const h = makeResolutionHarness({ failAudit: true });
  await assert.rejects(h.stats.resolveIncident("staff-1", "incident-42"), /audit indisponible/);
  assert.equal(h.isResolved(), false);
  assert.equal(h.calls.audits.length, 1);
  assert.ok(h.calls.transactions.includes(h.calls.audits[0].tx));
});

test("une résolution déjà effectuée ne crée pas un second événement d'audit", async () => {
  const h = makeResolutionHarness({ initiallyResolved: true });
  assert.deepEqual(await h.stats.resolveIncident("staff-1", "incident-42"), {
    id: "incident-42", resolved: true,
  });
  assert.equal(h.calls.audits.length, 0);
});


function makeCreationHarness({ failAudit = false } = {}) {
  const calls = { permission: [], audits: [], transactions: [], inserts: [] };
  let persisted = false;
  const db = {
    async transaction(callback) {
      let staged = false;
      const tx = {
        async query(sql, params = []) {
          assert.match(sql, /insert into ika_incidents/);
          calls.inserts.push({ sql, params });
          staged = true;
          return [];
        },
      };
      calls.transactions.push(tx);
      const result = await callback(tx);
      persisted = staged;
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
    isPersisted: () => persisted,
  };
}

test("la création d'un incident et son audit partagent une transaction", async () => {
  const h = makeCreationHarness();
  const result = await h.stats.createIncident("staff-1", {
    kind: "DB", severity: "CRITICAL", message: "  Incident de test  ",
  });
  assert.equal(result.kind, "DB");
  assert.equal(result.severity, "CRITICAL");
  assert.equal(h.isPersisted(), true);
  assert.equal(h.calls.audits.length, 1);
  assert.equal(h.calls.audits[0].action, "INCIDENT_CREATE");
  assert.equal(h.calls.audits[0].detail, result.id);
  assert.ok(h.calls.transactions.includes(h.calls.audits[0].tx));
  assert.equal(h.calls.inserts[0].params[3], "Incident de test");
});

test("un échec d'audit annule aussi la création de l'incident", async () => {
  const h = makeCreationHarness({ failAudit: true });
  await assert.rejects(h.stats.createIncident("staff-1", {
    kind: "DB", severity: "CRITICAL", message: "Incident de test",
  }), /audit indisponible/);
  assert.equal(h.isPersisted(), false);
  assert.equal(h.calls.audits.length, 1);
  assert.ok(h.calls.transactions.includes(h.calls.audits[0].tx));
});
