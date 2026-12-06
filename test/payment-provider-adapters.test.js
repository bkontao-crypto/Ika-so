import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createCinetpayProvider } from "../server/payments/cinetpay.js";
import { createPaydunyaProvider } from "../server/payments/paydunya.js";

const json = (data, ok = true) => ({ ok, async json() { return data; } });

test("CinetPay : crée un checkout XOF avec les URLs serveur et refuse un montant non multiple de 5", async () => {
  const calls = [];
  const provider = createCinetpayProvider({
    apiKey: "test-api-key", siteId: "site-123", publicUrl: "https://ika.test",
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return json({ code: "201", data: { payment_url: "https://checkout.test/cp-1" } });
    },
  });
  const out = await provider.createCheckout({
    id: "pay_123-ABC", amountXof: 1500, label: "Mise en avant",
    customer: { id: "user-1", name: "Client Test" },
  });
  assert.equal(out.providerRef, "pay123ABC");
  assert.equal(out.paymentUrl, "https://checkout.test/cp-1");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api-checkout.cinetpay.com/v2/payment");
  assert.equal(calls[0].options.method, "POST");
  const body = JSON.parse(calls[0].options.body);
  assert.equal(body.apikey, "test-api-key");
  assert.equal(body.site_id, "site-123");
  assert.equal(body.transaction_id, "pay123ABC");
  assert.equal(body.amount, 1500);
  assert.equal(body.currency, "XOF");
  assert.equal(body.notify_url, "https://ika.test/api/payments/webhook");
  assert.equal(body.return_url, "https://ika.test/#/paiements");
  assert.equal(body.customer_id, "user-1");
  assert.equal(body.customer_name, "Client Test");

  await assert.rejects(provider.createCheckout({ id: "bad", amountXof: 1001 }), /multiple de 5/);
  assert.equal(calls.length, 1, "un montant invalide ne doit pas appeler le fournisseur");
});

test("CinetPay : refuse la création si la réponse fournisseur est incomplète", async () => {
  const provider = createCinetpayProvider({
    apiKey: "key", siteId: "site", publicUrl: "https://ika.test",
    fetchImpl: async () => json({ code: "500", data: {} }, false),
  });
  await assert.rejects(provider.createCheckout({ id: "pay-1", amountXof: 1000 }), /pas pu être créé/);
});

test("CinetPay : la notification déclenche une vérification serveur et seul le statut vérifié décide", async () => {
  const calls = [];
  const provider = createCinetpayProvider({
    apiKey: "secret-key", siteId: "site-123", publicUrl: "https://ika.test",
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return json({ data: { status: "ACCEPTED", amount: "1500" } });
    },
  });
  const event = await provider.parseWebhook("cpm_trans_id=txn-123&cpm_site_id=site-123");
  assert.deepEqual(event, {
    eventId: "txn-123:ACCEPTED", providerRef: "txn-123", status: "PAID", amountXof: 1500,
  });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api-checkout.cinetpay.com/v2/payment/check");
  assert.deepEqual(JSON.parse(calls[0].options.body), {
    apikey: "secret-key", site_id: "site-123", transaction_id: "txn-123",
  });

  const failed = createCinetpayProvider({
    apiKey: "key", siteId: "site-123", publicUrl: "https://ika.test",
    fetchImpl: async () => json({ data: { status: "REFUSED", amount: "1500" } }),
  });
  assert.equal((await failed.parseWebhook("cpm_trans_id=txn-456")).status, "FAILED");
});

test("CinetPay : ignore WAITING et refuse notification invalide ou confirmation sans statut", async () => {
  let calls = 0;
  const pending = createCinetpayProvider({
    apiKey: "key", siteId: "site-123", publicUrl: "https://ika.test",
    fetchImpl: async () => { calls += 1; return json({ data: { status: "WAITING_FOR_CUSTOMER" } }); },
  });
  assert.deepEqual(await pending.parseWebhook("cpm_trans_id=txn-pending"), { ignore: true });
  assert.equal(calls, 1);
  await assert.rejects(pending.parseWebhook("cpm_site_id=site-123"), /notification invalide/);
  await assert.rejects(pending.parseWebhook("cpm_trans_id=txn&cpm_site_id=other"), /notification invalide/);
  assert.equal(calls, 1, "une notification invalide ne doit pas appeler le fournisseur");

  const incomplete = createCinetpayProvider({
    apiKey: "key", siteId: "site-123", publicUrl: "https://ika.test",
    fetchImpl: async () => json({ data: {} }),
  });
  await assert.rejects(incomplete.parseWebhook("cpm_trans_id=txn"), /vérification impossible/);
});

test("PayDunya : crée un checkout en sandbox avec identifiant interne et URLs de retour", async () => {
  const calls = [];
  const provider = createPaydunyaProvider({
    masterKey: "master-test", privateKey: "private-test", token: "token-test",
    publicUrl: "https://ika.test", storeName: "IKA SO TEST",
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return json({ response_code: "00", token: "invoice/token", response_text: "https://checkout.test/pd-1" });
    },
  });
  const out = await provider.createCheckout({
    id: "pay-789", amountXof: 2500, label: "Abonnement Premium",
    customer: { name: "Client Test", email: "client@test.local", phone: "+22370000000" },
  });
  assert.equal(out.providerRef, "invoice/token");
  assert.equal(out.paymentUrl, "https://checkout.test/pd-1");
  assert.equal(calls[0].url, "https://app.paydunya.com/sandbox-api/v1/checkout-invoice/create");
  assert.equal(calls[0].options.method, "POST");
  assert.equal(calls[0].options.headers["PAYDUNYA-MASTER-KEY"], "master-test");
  assert.equal(calls[0].options.headers["PAYDUNYA-PRIVATE-KEY"], "private-test");
  assert.equal(calls[0].options.headers["PAYDUNYA-TOKEN"], "token-test");
  const body = JSON.parse(calls[0].options.body);
  assert.equal(body.invoice.total_amount, 2500);
  assert.equal(body.invoice.customer.email, "client@test.local");
  assert.equal(body.store.name, "IKA SO TEST");
  assert.deepEqual(body.custom_data, { payment_id: "pay-789" });
  assert.equal(body.actions.callback_url, "https://ika.test/api/payments/webhook");
  assert.equal(body.actions.return_url, "https://ika.test/#/paiements");
  assert.equal(body.actions.cancel_url, "https://ika.test/#/paiements");
});

test("PayDunya : refuse une création sans code succès et jeton", async () => {
  const provider = createPaydunyaProvider({
    masterKey: "master", privateKey: "private", token: "token", publicUrl: "https://ika.test",
    fetchImpl: async () => json({ response_code: "01", response_text: "refus" }),
  });
  await assert.rejects(provider.createCheckout({ id: "pay-1", amountXof: 1000 }), /pas pu être créé/);
});

test("PayDunya : vérifie le hash IPN puis confirme le statut auprès du fournisseur", async () => {
  const masterKey = "master-secret";
  const hash = createHash("sha512").update(masterKey).digest("hex");
  const calls = [];
  const provider = createPaydunyaProvider({
    masterKey, privateKey: "private", token: "token", mode: "test", publicUrl: "https://ika.test",
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return json({ response_code: "00", status: "completed", invoice: { total_amount: "2500" } });
    },
  });
  const event = await provider.parseWebhook(new URLSearchParams({
    "data[hash]": hash, "data[invoice][token]": "token/with space",
  }).toString());
  assert.deepEqual(event, {
    eventId: "token/with space:completed", providerRef: "token/with space", status: "PAID", amountXof: 2500,
  });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://app.paydunya.com/sandbox-api/v1/checkout-invoice/confirm/token%2Fwith%20space");
  assert.equal(calls[0].options.headers["PAYDUNYA-MASTER-KEY"], masterKey);
});

test("PayDunya : hash invalide ou jeton absent refusé sans confirmation réseau", async () => {
  let calls = 0;
  const provider = createPaydunyaProvider({
    masterKey: "master-secret", privateKey: "private", token: "token", publicUrl: "https://ika.test",
    fetchImpl: async () => { calls += 1; return json({ response_code: "00", status: "completed" }); },
  });
  await assert.rejects(provider.parseWebhook("data%5Bhash%5D=wrong&data%5Binvoice%5D%5Btoken%5D=abc"), /hash invalide/);
  const hash = createHash("sha512").update("master-secret").digest("hex");
  await assert.rejects(provider.parseWebhook(new URLSearchParams({ "data[hash]": hash }).toString()), /hash invalide/);
  assert.equal(calls, 0);
});

test("PayDunya : pending est ignoré, statut non confirmé refusé et échec fournisseur classé FAILED", async () => {
  const hash = createHash("sha512").update("master").digest("hex");
  const body = new URLSearchParams({ "data[hash]": hash, "data[invoice][token]": "invoice-1" }).toString();
  const pending = createPaydunyaProvider({
    masterKey: "master", privateKey: "private", token: "token", publicUrl: "https://ika.test",
    fetchImpl: async () => json({ response_code: "00", status: "pending" }),
  });
  assert.deepEqual(await pending.parseWebhook(body), { ignore: true });

  const failed = createPaydunyaProvider({
    masterKey: "master", privateKey: "private", token: "token", publicUrl: "https://ika.test",
    fetchImpl: async () => json({ response_code: "00", status: "cancelled", invoice: { total_amount: "2500" } }),
  });
  const event = await failed.parseWebhook(body);
  assert.equal(event.status, "FAILED");
  assert.equal(event.amountXof, 2500);

  const invalid = createPaydunyaProvider({
    masterKey: "master", privateKey: "private", token: "token", publicUrl: "https://ika.test",
    fetchImpl: async () => json({ response_code: "99", status: "completed" }),
  });
  await assert.rejects(invalid.parseWebhook(body), /confirmation impossible/);
});
