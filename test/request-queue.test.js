import test from "node:test";
import assert from "node:assert/strict";
import { filterRequestQueue, normalizeRequestQueue, paginateRequestQueue } from "../public/js/owner/request-queue.js";

const now = Date.parse("2026-12-09T12:00:00.000Z");
const at = (hours) => new Date(now - hours * 60 * 60_000).toISOString();

test("file centrale : normalise les quatre domaines et conserve les données métier", () => {
  const rows = normalizeRequestQueue({
    advertisers: [{ id: "a1", type: "AGENCE", status: "UNDER_REVIEW", full_name: "Mali Immo", created_at: at(12) }],
    listings: [{ id: "l1", title: "Villa ACI", neighborhood: "ACI 2000", ownerName: "Baba", createdAt: at(80) }],
    featured: [{ id: "f1", title: "Terrain", requesterName: "Awa", status: "PENDING", createdAt: at(30) }],
    premium: [{ id: "p1", name: "Moussa", status: "PENDING", months: 2, createdAt: at(10), reviewDueAt: at(-2) }],
  }, now);
  assert.deepEqual(rows.map((r) => r.key), ["listings", "featured", "advertisers", "premium"]);
  assert.equal(rows.find((r) => r.key === "advertisers").raw.id, "a1");
  assert.equal(rows.find((r) => r.key === "advertisers").statusLabel, "En cours d'examen");
  assert.equal(rows.find((r) => r.key === "listings").late, true);
  assert.equal(rows.find((r) => r.key === "premium").late, true);
});

test("file centrale : filtres par module, statut, retard, ancienneté et recherche", () => {
  const rows = normalizeRequestQueue({
    advertisers: [
      { id: "a1", type: "AGENCE", status: "PENDING", full_name: "Mali Immo", created_at: at(12) },
      { id: "a2", type: "PARTICULIER", status: "ADDITIONAL_INFO_REQUIRED", full_name: "Awa", created_at: at(90) },
    ],
    listings: [{ id: "l1", title: "Villa ACI", createdAt: at(80) }],
    premium: [{ id: "p1", name: "Moussa", status: "PENDING", createdAt: at(10), reviewDueAt: at(-1) }],
  }, now);
  assert.deepEqual(filterRequestQueue(rows, { module: "advertisers" }, now).map((r) => r.id), ["a2", "a1"]);
  assert.deepEqual(filterRequestQueue(rows, { status: "ADDITIONAL_INFO_REQUIRED" }, now).map((r) => r.id), ["a2"]);
  assert.deepEqual(filterRequestQueue(rows, { priority: "LATE" }, now).map((r) => r.id), ["a2", "l1", "p1"]);
  assert.deepEqual(filterRequestQueue(rows, { age: "LT24" }, now).map((r) => r.id), ["p1", "a1"]);
  assert.deepEqual(filterRequestQueue(rows, { search: "villa" }, now).map((r) => r.id), ["l1"]);
});

test("file centrale : pagination bornée et pages vides stables", () => {
  const rows = Array.from({ length: 45 }, (_, i) => ({ id: String(i) }));
  const second = paginateRequestQueue(rows, 2, 20);
  assert.equal(second.total, 45);
  assert.equal(second.from, 21);
  assert.equal(second.to, 40);
  assert.equal(second.items.length, 20);
  const last = paginateRequestQueue(rows, 99, 20);
  assert.equal(last.page, 3);
  assert.equal(last.items.length, 5);
  assert.equal(paginateRequestQueue([], 1, 20).pages, 1);
});
