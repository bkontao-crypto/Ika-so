import test from "node:test";
import assert from "node:assert/strict";
import { createPayments } from "../server/services/payments.js";
import { createFakeProvider, sign } from "../server/payments/providers.js";

function setup() {
  const log = [];
  const audits = [];
  let payment = null;
  const events = new Set();
  const query = async (sql, params = []) => {
    log.push({ sql, params });
    if (/from ika_payments where user_id = \$1 and kind = 'NOTIFICATION_CREDIT'/.test(sql)) {
      return payment?.status === "PENDING" ? [payment] : [];
    }
    if (/insert into ika_payments/.test(sql)) {
      payment = {
        id: params[0], user_id: params[1], amount_xof: params[2], notification_credit_xof: params[2],
        provider: params[3], kind: "NOTIFICATION_CREDIT", status: "PENDING", applied_at: null,
      };
      return [];
    }
    if (/from ika_users u left join/.test(sql)) return [{ name: "Awa", email: "awa@example.ml", phone: "70000000" }];
    if (/update ika_payments set provider_ref/.test(sql)) {
      payment.provider_ref = params[1]; payment.checkout_url = params[2]; return [];
    }
    if (/select \* from ika_payments where id/.test(sql)) return payment ? [payment] : [];
    if (/insert into ika_payment_events/.test(sql)) { if (events.has(params[1])) return []; events.add(params[1]); return [{ event_id: params[1] }]; }
    if (/select \* from ika_payments where provider =/.test(sql)) return payment ? [payment] : [];
    if (/update ika_payments set status = 'MISMATCH'/.test(sql)) { payment.status = "MISMATCH"; return [{ id: payment.id }]; }
    if (/update ika_payments set status = 'PAID'/.test(sql)) { payment.status = "PAID"; return [{ id: payment.id }]; }
    if (/update ika_payments set applied_at = now\(\)/.test(sql)) { payment.applied_at = new Date(); return [payment]; }
    if (/insert into ika_invoices/.test(sql)) return [];
    return [];
  };
  const db = { query, transaction: (fn) => fn({ query }) };
  const accounts = { requireActive: async () => {}, audit: async (...args) => { audits.push(args); } };
  const provider = createFakeProvider({ secret: "wallet-secret" });
  const credits = [];
  const notificationBilling = { async credit(tx, userId, amount, reference) { credits.push({ tx, userId, amount, reference }); return true; }, async refundTopup() { const error = new Error("credits consumed"); error.status = 409; throw error; } };
  const payments = createPayments({ db }, accounts, provider, null, async () => ({ onlineEnabled: true }), async () => true, async () => true, null, notificationBilling);
  return { log, audits, get payment() { return payment; }, payments, credits };
}

test("recharge portefeuille : le montant est validé et un paiement NOTIFICATION_CREDIT est créé", async () => {
  const h = setup();
  await assert.rejects(h.payments.checkoutNotificationCredits("u1", 499), (e) => e.status === 400);
  const result = await h.payments.checkoutNotificationCredits("u1", 5000);
  assert.equal(result.payment.kind, "NOTIFICATION_CREDIT");
  assert.equal(result.payment.amountXof, 5000);
  assert.equal(h.payment.notification_credit_xof, 5000);
  assert.equal(h.credits.length, 0, "aucun crédit avant le webhook fournisseur");
  const retry = await h.payments.checkoutNotificationCredits("u1", 5000);
  assert.equal(retry.payment.id, result.payment.id, "une recharge identique en attente est réutilisée");
  assert.equal(h.log.filter((entry) => /insert into ika_payments/.test(entry.sql)).length, 1);
});

test("un remboursement fournisseur après consommation des crédits reste à rapprocher sans marquer le paiement remboursé", async () => {
  const h = setup();
  await h.payments.checkoutNotificationCredits("u1", 5000);
  const paidRaw = JSON.stringify({ eventId: "wallet-paid-2", providerRef: h.payment.provider_ref, status: "PAID", amountXof: 5000 });
  await h.payments.webhook(paidRaw, { "x-ika-signature": sign("wallet-secret", paidRaw) });
  const refundRaw = JSON.stringify({ eventId: "wallet-refund-2", providerRef: h.payment.provider_ref, status: "REFUNDED", amountXof: 5000, refundRef: "refund-1" });
  assert.deepEqual(await h.payments.webhook(refundRaw, { "x-ika-signature": sign("wallet-secret", refundRaw) }), { ok: true });
  assert.equal(h.payment.status, "PAID");
  assert.ok(h.audits.some((entry) => entry[1] === "PAYMENT_REFUND_REQUIRES_MANUAL"));
});

test("webhook signé : le portefeuille est crédité une seule fois après paiement confirmé", async () => {
  const h = setup();
  await h.payments.checkoutNotificationCredits("u1", 5000);
  const raw = JSON.stringify({ eventId: "wallet-event-1", providerRef: h.payment.provider_ref, status: "PAID", amountXof: 5000 });
  const result = await h.payments.webhook(raw, { "x-ika-signature": sign("wallet-secret", raw) });
  assert.deepEqual(result, { ok: true });
  assert.equal(h.credits.length, 1);
  assert.equal(h.credits[0].userId, "u1");
  assert.equal(h.credits[0].amount, 5000);
  assert.equal(h.credits[0].reference, h.payment.id);
  assert.ok(h.log.some((entry) => /insert into ika_invoices/.test(entry.sql)));
});


test("webhook signé : un montant incohérent place le paiement en MISMATCH sans crédit ni facture", async () => {
  const h = setup();
  await h.payments.checkoutNotificationCredits("u1", 5000);
  const raw = JSON.stringify({ eventId: "wallet-mismatch-1", providerRef: h.payment.provider_ref, status: "PAID", amountXof: 4500 });
  assert.deepEqual(await h.payments.webhook(raw, { "x-ika-signature": sign("wallet-secret", raw) }), { ok: true, mismatch: true });
  assert.equal(h.payment.status, "MISMATCH");
  assert.equal(h.payment.applied_at, null);
  assert.equal(h.credits.length, 0);
  assert.equal(h.log.some((entry) => /insert into ika_invoices/.test(entry.sql)), false);
});

test("webhook signé : un remboursement partiel est journalisé, conserve PAID et son rejeu ne double pas l'audit", async () => {
  const h = setup();
  await h.payments.checkoutNotificationCredits("u1", 5000);
  const paidRaw = JSON.stringify({ eventId: "wallet-paid-partial", providerRef: h.payment.provider_ref, status: "PAID", amountXof: 5000 });
  await h.payments.webhook(paidRaw, { "x-ika-signature": sign("wallet-secret", paidRaw) });
  const partialRaw = JSON.stringify({ eventId: "wallet-partial-refund-1", providerRef: h.payment.provider_ref, status: "REFUNDED", amountXof: 2000, refundRef: "partial-ref-1" });
  const headers = { "x-ika-signature": sign("wallet-secret", partialRaw) };
  assert.deepEqual(await h.payments.webhook(partialRaw, headers), { ok: true, ignored: "partial" });
  assert.equal(h.payment.status, "PAID");
  assert.equal(h.audits.filter((entry) => entry[1] === "PAYMENT_REFUND_PARTIAL").length, 1);
  assert.match(h.audits.find((entry) => entry[1] === "PAYMENT_REFUND_PARTIAL")[3], /2000 sur 5000 FCFA/);
  assert.deepEqual(await h.payments.webhook(partialRaw, headers), { ok: true, duplicate: true });
  assert.equal(h.audits.filter((entry) => entry[1] === "PAYMENT_REFUND_PARTIAL").length, 1);
});
