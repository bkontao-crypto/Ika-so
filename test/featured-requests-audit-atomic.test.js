// TASK-025 : décision de mise à la une, mutation de l'annonce et audits atomiques.
import test from "node:test";
import assert from "node:assert/strict";
import { createFeaturedRequests } from "../server/services/featured-requests.js";
import { createModeration } from "../server/services/moderation.js";

function harness({ failRequestAudit = false } = {}) {
  const committed = [];
  const transactionCalls = [];
  const databaseCalls = [];
  const request = { id: "fr_1", listing_id: "listing_1", requester_id: "owner_1", status: "PENDING" };
  const db = {
    async query(sql, params = []) {
      databaseCalls.push({ sql, params });
      return [];
    },
    async transaction(callback) {
      const pending = [];
      const tx = {
        async query(sql, params = []) {
          transactionCalls.push({ sql, params });
          pending.push({ sql, params });
          if (sql.includes("select * from ika_featured_requests")) return [{ ...request }];
          if (sql.includes("update ika_featured_requests")) return [{ id: request.id }];
          if (sql.includes("select status, visibility from ika_listings")) return [{ status: "PUBLISHED", visibility: "NORMAL" }];
          if (sql.includes("select value from ika_settings")) return [{ value: "6" }];
          if (sql.includes("select count(*)::int as n")) return [{ n: 0 }];
          return [];
        },
      };
      const result = await callback(tx);
      committed.push(...pending);
      return result;
    },
  };
  const accounts = {
    async requirePermission() {},
    async audit(_actor, action, _listing, _note, tx) {
      assert.ok(tx, "l'audit doit recevoir le client de la transaction");
      await tx.query("insert into ika_audit (action) values ($1)", [action]);
      if (failRequestAudit && action === "FEATURED_REQUEST_ACCEPT") throw new Error("audit indisponible");
    },
  };
  const moderationAudit = {
    async log(_actor, event, tx) {
      assert.ok(tx, "l'audit de modération doit recevoir le client de la transaction");
      await tx.query("insert into ika_moderation_audit (action) values ($1)", [event.action]);
    },
  };
  const moderation = createModeration({ db }, accounts, {}, moderationAudit);
  const service = createFeaturedRequests({ db, accounts, moderation });
  return { service, committed, transactionCalls, databaseCalls };
}

test("acceptation : demande, mise à la une et audits partagent une transaction", async () => {
  const h = harness();
  const result = await h.service.decide("staff_1", "fr_1", { action: "ACCEPT", months: 1 });
  assert.deepEqual(result, { ok: true, status: "ACCEPTED" });
  assert.equal(h.databaseCalls.length, 0, "aucune écriture ne doit sortir de la transaction");
  const sql = h.committed.map((entry) => entry.sql).join("\n");
  assert.match(sql, /update ika_featured_requests/);
  assert.match(sql, /update ika_listings set featured_until/);
  assert.match(sql, /insert into ika_audit/);
  assert.match(sql, /insert into ika_moderation_audit/);
  assert.ok(h.transactionCalls.some((entry) => entry.sql.includes("pg_advisory_xact_lock")));
});

test("refus : statut et audit partagent une transaction sans mise à la une", async () => {
  const h = harness();
  const result = await h.service.decide("staff_1", "fr_1", { action: "REJECT", note: "Motif valide" });
  assert.deepEqual(result, { ok: true, status: "REJECTED" });
  const sql = h.committed.map((entry) => entry.sql).join("\n");
  assert.match(sql, /update ika_featured_requests/);
  assert.match(sql, /insert into ika_audit/);
  assert.doesNotMatch(sql, /update ika_listings set featured_until/);
});

test("échec de l'audit de décision : toutes les écritures sont annulées", async () => {
  const h = harness({ failRequestAudit: true });
  await assert.rejects(
    h.service.decide("staff_1", "fr_1", { action: "ACCEPT", months: 1 }),
    /audit indisponible/,
  );
  assert.equal(h.committed.length, 0, "aucune écriture ne doit être commitée");
  assert.equal(h.databaseCalls.length, 0);
});
