import test from "node:test";
import assert from "node:assert/strict";
import { creditsFromItems, creditsFromSubscriptionItems } from "../server/lib/publication-credits.js";

test("publication : annonces incluses × achats ; absent = une annonce par achat (comportement d'avant)", () => {
  assert.deepEqual(creditsFromItems([{ quantity: 1, duration_days: 30 }]), [{ count: 1, days: 30 }]);
  assert.deepEqual(creditsFromItems([{ quantity: 2, duration_days: 30, listings_included: 5 }]), [{ count: 10, days: 30 }]);
  assert.deepEqual(creditsFromItems([{ quantity: 1, duration_days: 7, listings_included: null }, { quantity: 3, duration_days: 30, listings_included: 2 }]), [{ count: 1, days: 7 }, { count: 6, days: 30 }]);
  for (const bad of [0, -1, 1.5, "x"]) assert.throws(() => creditsFromItems([{ quantity: 1, duration_days: 30, listings_included: bad }]), RangeError);
  assert.throws(() => creditsFromItems([{ quantity: 200, duration_days: 30, listings_included: 6 }]), RangeError, "plafond de 1000 crédits par commande");
});

test("abonnement : annonces incluses valables toute la durée achetée ; absent = aucune", () => {
  assert.deepEqual(creditsFromSubscriptionItems([{ quantity: 1, duration_days: 30, listings_included: 3 }]), [{ count: 3, days: 30 }]);
  assert.deepEqual(creditsFromSubscriptionItems([{ quantity: 2, duration_days: 30, listings_included: 3 }]), [{ count: 3, days: 60 }]);
  assert.deepEqual(creditsFromSubscriptionItems([{ quantity: 1, duration_days: 30 }]), []);
  assert.deepEqual(creditsFromSubscriptionItems([]), []);
  assert.throws(() => creditsFromSubscriptionItems([{ quantity: 200, duration_days: 30, listings_included: 1 }]), RangeError, "plus de 3660 jours");
  assert.throws(() => creditsFromSubscriptionItems([{ quantity: 1, duration_days: 30, listings_included: 0 }]), RangeError);
});
