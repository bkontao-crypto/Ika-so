import test from "node:test";
import assert from "node:assert/strict";
import { ORDER_STATUSES, ORDER_TRANSITIONS, canTransition, lineAmount } from "../server/lib/orders.js";

test("commandes : transitions autorisées et statuts définitifs", () => {
  assert.ok(canTransition("DRAFT", "PENDING_PAYMENT"));
  assert.ok(canTransition("PENDING_PAYMENT", "PAID"));
  assert.ok(canTransition("PAID", "FULFILLED"));
  assert.ok(canTransition("FULFILLED", "REFUNDED"));
  for (const [from, to] of [["DRAFT", "PAID"], ["DRAFT", "FULFILLED"], ["PENDING_PAYMENT", "FULFILLED"], ["PAID", "CANCELLED"], ["PAID", "PENDING_PAYMENT"]]) assert.equal(canTransition(from, to), false, `${from} → ${to}`);
  for (const final of ["CANCELLED", "EXPIRED", "FAILED", "REFUNDED"]) for (const to of ORDER_STATUSES) assert.equal(canTransition(final, to), false, `${final} est définitif`);
  for (const [from, list] of Object.entries(ORDER_TRANSITIONS)) { assert.ok(ORDER_STATUSES.includes(from)); for (const to of list) assert.ok(ORDER_STATUSES.includes(to)); }
});

test("commandes : montants entiers, quantité bornée, commission sans arrondi vers le haut", () => {
  assert.equal(lineAmount({ pricingMode: "FIXED", unitAmount: 2500, quantity: 3 }), 7500);
  assert.equal(lineAmount({ pricingMode: "PERCENT", rateBp: 250, base: 1999, quantity: 1 }), 49);
  for (const q of [0, -1, 1.5, 1001, "2"]) assert.throws(() => lineAmount({ pricingMode: "FIXED", unitAmount: 1, quantity: q }), RangeError);
  assert.throws(() => lineAmount({ pricingMode: "FIXED", unitAmount: 1.5 }), RangeError);
  assert.throws(() => lineAmount({ pricingMode: "FIXED", unitAmount: -1 }), RangeError);
  assert.throws(() => lineAmount({ pricingMode: "PERCENT", rateBp: null, base: 10 }), RangeError);
});
