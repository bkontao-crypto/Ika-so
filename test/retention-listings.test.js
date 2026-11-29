import test from "node:test";
import assert from "node:assert/strict";
import { applyRetention, planRetention } from "../server/lib/retention.js";

function fakeDb() {
  const statements = [];
  const query = async (sql) => {
    statements.push(sql);
    if (/count\(\*\)::int as n/i.test(sql)) return [{ n: 2 }];
    return [];
  };
  return {
    statements,
    query,
    transaction: async (fn) => fn({ query }),
  };
}

test("la simulation signale les annonces expirées et archivées comme conservées", async () => {
  const db = fakeDb();
  const plan = await planRetention(db);
  const preserved = plan.find((r) => r.key === "preserved_closed_listings");
  assert.ok(preserved);
  assert.equal(preserved.reportOnly, true);
  assert.equal(preserved.count, 2);
});

test("la purge de rétention ne supprime jamais les annonces EXPIRED ou ARCHIVED", async () => {
  const db = fakeDb();
  const result = await applyRetention(db);
  const preserved = result.find((r) => r.key === "preserved_closed_listings");
  assert.deepEqual(preserved, { key: "preserved_closed_listings", count: 2, preserved: true });
  const listingDeletes = db.statements.filter((sql) => /delete\s+from\s+ika_listings/i.test(sql));
  assert.ok(listingDeletes.every((sql) => /l\.status = 'REJECTED'/i.test(sql)));
  assert.equal(db.statements.some((sql) => /delete\s+from\s+ika_listing_events/i.test(sql)), false);
});
