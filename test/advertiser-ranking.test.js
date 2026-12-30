import test from "node:test";
import assert from "node:assert/strict";
import { compareDirectory, filterDirectory } from "../server/lib/advertiser-ranking.js";

const item = (overrides = {}) => ({
  id: "x", name: "Annonceur", score: 50, rating: { count: 2 },
  boosted: false, partnerBoosted: false, certified: true, role: "Agence",
  neighborhood: "Bamako", ...overrides,
});

test("la mise en avant professionnelle payante passe avant la mise à la une d'une annonce", () => {
  const partner = item({ id: "partner", partnerBoosted: true, score: 10 });
  const listing = item({ id: "listing", boosted: true, score: 100 });
  assert.ok(compareDirectory(partner, listing) < 0);
});

test("les professionnels boostés sont filtrés séparément des annonces mises à la une", () => {
  const partner = item({ id: "partner", partnerBoosted: true });
  const listing = item({ id: "listing", boosted: true });
  assert.deepEqual(filterDirectory([partner, listing], { kind: "boosted-certified" }).map((x) => x.id), ["partner"]);
});

test("une mise en avant professionnelle expirée ne passe pas dans le filtre", () => {
  const ordinary = item({ id: "ordinary", partnerBoosted: false });
  assert.deepEqual(filterDirectory([ordinary], { kind: "boosted-certified" }), []);
});
