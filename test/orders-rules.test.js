// Cycle de vie des commandes (§17.2 du cahier d'ordonnance) : transitions autorisées et calcul des montants (module pur).
import test from "node:test";
import assert from "node:assert/strict";
import { ORDER_STATUSES, ORDER_TRANSITIONS, canTransition, nextStatuses, lineAmount } from "../server/lib/orders.js";
import { createOrders } from "../server/services/orders.js";

test("commandes : statuts du §17.2 et transitions contrôlées", () => {
  assert.deepEqual(ORDER_STATUSES, ["DRAFT", "PENDING", "PAYMENT_INITIATED", "PAID", "FAILED", "CANCELLED", "REFUND_REQUESTED", "REFUNDED", "ACTIVATED", "EXPIRED"]);
  assert.ok(canTransition("DRAFT", "PENDING"));
  assert.ok(canTransition("PENDING", "PAYMENT_INITIATED"));
  assert.ok(canTransition("PAYMENT_INITIATED", "PAID"));
  assert.ok(canTransition("PAID", "ACTIVATED"));
  assert.ok(canTransition("ACTIVATED", "REFUNDED"));
  assert.ok(canTransition("CANCELLED", "PAID"), "une confirmation tardive du fournisseur reste tracée");
  for (const [from, to] of [["DRAFT", "PAID"], ["DRAFT", "ACTIVATED"], ["PENDING", "ACTIVATED"], ["PAYMENT_INITIATED", "ACTIVATED"], ["PAID", "CANCELLED"], ["PAID", "PENDING"], ["CANCELLED", "PAYMENT_INITIATED"], ["INCONNU", "PAID"]]) {
    assert.equal(canTransition(from, to), false, `${from} → ${to} : jamais de service activé sans paiement confirmé, jamais de retour en arrière`);
  }
  for (const to of ORDER_STATUSES) assert.equal(canTransition("REFUNDED", to), false, "un remboursement est définitif");
  assert.deepEqual(nextStatuses("REFUNDED"), []);
  for (const [from, list] of Object.entries(ORDER_TRANSITIONS)) { assert.ok(ORDER_STATUSES.includes(from)); for (const to of list) assert.ok(ORDER_STATUSES.includes(to)); }
});

test("commandes : montants entiers, quantité bornée, commission sans arrondi vers le haut", () => {
  assert.equal(lineAmount({ pricingMode: "FIXED", unitAmount: 2500, quantity: 3 }), 7500);
  assert.equal(lineAmount({ pricingMode: "FIXED", unitAmount: 0 }), 0);
  assert.equal(lineAmount({ pricingMode: "PERCENT", rateBp: 250, base: 1999, quantity: 1 }), 49);
  for (const q of [0, -1, 1.5, 1001, "2"]) assert.throws(() => lineAmount({ pricingMode: "FIXED", unitAmount: 1, quantity: q }), RangeError);
  assert.throws(() => lineAmount({ pricingMode: "FIXED", unitAmount: 1.5 }), RangeError);
  assert.throws(() => lineAmount({ pricingMode: "FIXED", unitAmount: -1 }), RangeError);
  assert.throws(() => lineAmount({ pricingMode: "FIXED", unitAmount: "100" }), RangeError);
  assert.throws(() => lineAmount({ pricingMode: "FIXED", unitAmount: Number.MAX_SAFE_INTEGER, quantity: 2 }), RangeError);
  assert.throws(() => lineAmount({ pricingMode: "PERCENT", rateBp: null, base: 10 }), RangeError);
});


test("commandes : une notification de remboursement est envoyée après la validation du hook", async () => {
  let hooks = null;
  const sent = [];
  createOrders({
    db: { async query() { return []; } },
    accounts: {},
    monetization: {},
    payments: { setOrderHooks(value) { hooks = value; } },
    notify: async (userId, payload) => { sent.push({ userId, payload }); },
  });
  assert.equal(typeof hooks?.afterRefund, "function");
  await hooks.afterRefund(
    { id: "pay-1", order_id: "ord-1" },
    { userId: "user-1", orderReference: "IKA-2026-000001", reason: "Remboursement confirmé" },
  );
  assert.equal(sent.length, 1);
  assert.equal(sent[0].userId, "user-1");
  assert.equal(sent[0].payload.kind, "ORDER_REFUNDED");
  assert.match(sent[0].payload.title, /IKA-2026-000001/);
  assert.match(sent[0].payload.body, /service associé a été retiré/);
  assert.equal(sent[0].payload.link, "#/paiements");
});

test("commandes : une notification explicite est envoyée après échec de paiement", async () => {
  let hooks = null;
  const sent = [];
  createOrders({
    db: { async query() { return []; } },
    accounts: {},
    monetization: {},
    payments: { setOrderHooks(value) { hooks = value; } },
    notify: async (userId, payload) => { sent.push({ userId, payload }); },
  });
  await hooks.afterFailed(
    { id: "pay-2", order_id: "ord-2" },
    { userId: "user-2", orderReference: "IKA-2026-000043", note: "Paiement expiré" },
  );
  assert.equal(sent.length, 1);
  assert.equal(sent[0].userId, "user-2");
  assert.equal(sent[0].payload.kind, "ORDER_PAYMENT_FAILED");
  assert.match(sent[0].payload.body, /Vous pouvez réessayer/);
});
