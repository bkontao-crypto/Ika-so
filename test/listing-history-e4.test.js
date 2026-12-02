import test from "node:test";
import assert from "node:assert/strict";
import { createModeration } from "../server/services/moderation.js";

function makeModeration(decision) {
  const log = [];
  const audit = [];
  const db = {
    query: async (sql, params = []) => {
      log.push({ sql, params });
      if (/select owner_id, title from ika_listings/.test(sql)) return [{ owner_id: "owner-1", title: "Villa test" }];
      return [];
    },
    transaction: async (fn) => fn({
      query: async (sql, params = []) => {
        log.push({ sql, params });
        if (/with paid as/.test(sql)) return [{ id: "L1", status: "PUBLISHED" }];
        if (/update ika_listings\s+set status = 'REJECTED'/.test(sql)) return [{ id: "L1" }];
        return [];
      },
    }),
  };
  const accounts = {
    requirePermission: async () => {},
    audit: async (...args) => { audit.push(args); },
  };
  const engagement = { notify: async () => {}, onPublished: async () => ({ notified: 0 }) };
  return { svc: createModeration({ db }, accounts, engagement), log, audit };
}

test("E4 : une validation écrit APPROVE dans ika_listing_events dans la transaction", async () => {
  const { svc, log, audit } = makeModeration();
  await svc.decide("staff-1", "L1", "APPROVE", "");
  const event = log.find((q) => /insert into ika_listing_events/.test(q.sql));
  assert.ok(event);
  assert.deepEqual(event.params, ["L1", "staff-1", "PUBLISHED"]);
  assert.match(event.sql, /'STAFF','APPROVE','PENDING'/);
  assert.equal(audit[0]?.[4] != null, true, "l'audit doit utiliser la même transaction");
});

test("E4 : un refus écrit REJECT dans ika_listing_events dans la transaction", async () => {
  const { svc, log, audit } = makeModeration();
  await svc.decide("staff-1", "L1", "REJECT", "Dossier incomplet");
  const event = log.find((q) => /insert into ika_listing_events/.test(q.sql));
  assert.ok(event);
  assert.deepEqual(event.params, ["L1", "staff-1"]);
  assert.match(event.sql, /'STAFF','REJECT','PENDING','REJECTED'/);
  assert.equal(audit[0]?.[4] != null, true, "l'audit doit utiliser la même transaction");
});
