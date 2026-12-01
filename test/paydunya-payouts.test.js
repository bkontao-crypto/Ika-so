import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createPayDunyaPayoutProvider, normalizePayDunyaStatus, parsePayDunyaFee } from "../server/lib/paydunya-payouts.js";

const config = {
  masterKey: "master-test", privateKey: "private-test", token: "token-test",
  apiBaseUrl: "https://app.paydunya.com/api/v2/disburse",
  callbackUrl: "https://ika-so.example/api/webhooks/paydunya/payouts",
};

test("PayDunya : statut normalisé et inconnu non assimilé à un succès", () => {
  assert.equal(normalizePayDunyaStatus("pending"), "PENDING");
  assert.equal(normalizePayDunyaStatus("success"), "SUCCESS");
  assert.equal(normalizePayDunyaStatus("created"), "CREATED");
  assert.equal(normalizePayDunyaStatus("timeout"), "UNKNOWN");
});

test("PayDunya : frais entiers XOF uniquement", () => {
  assert.equal(parsePayDunyaFee("0"), 0);
  assert.equal(parsePayDunyaFee("125"), 125);
  assert.equal(parsePayDunyaFee("75.00"), 75);
  assert.throws(() => parsePayDunyaFee("1.25"), /illisibles/);
});

test("PayDunya : désactivé sans clés, URL HTTPS exacte ou callback HTTPS", () => {
  assert.equal(createPayDunyaPayoutProvider({ ...config, masterKey: "" }).configured, false);
  assert.equal(createPayDunyaPayoutProvider({ ...config, apiBaseUrl: "http://app.paydunya.com/api/v2/disburse" }).configured, false);
  assert.equal(createPayDunyaPayoutProvider({ ...config, apiBaseUrl: "https://evil.example/api/v2/disburse" }).configured, false);
  assert.equal(createPayDunyaPayoutProvider({ ...config, callbackUrl: "" }).configured, false);
});

test("PayDunya : crée une facture Orange Money Mali avec le numéro sans indicatif", async () => {
  const calls = [];
  const provider = createPayDunyaPayoutProvider({
    ...config,
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return { ok: true, json: async () => ({ response_code: "00", disburse_token: "TOKEN12345678" }) };
    },
  });
  const result = await provider.createInvoice({ phone: "+22370000001", amount: 5000 });
  assert.deepEqual(result, { token: "TOKEN12345678", responseCode: "00" });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://app.paydunya.com/api/v2/disburse/get-invoice");
  assert.deepEqual(JSON.parse(calls[0].options.body), {
    account_alias: "70000001", amount: 5000, withdraw_mode: "orange-money-mali", callback_url: config.callbackUrl,
  });
  assert.equal(calls[0].options.headers["PAYDUNYA-MASTER-KEY"], config.masterKey);
});

test("PayDunya : soumission pending puis vérification SUCCESS et frais", async () => {
  const replies = [
    { response_code: "00", status: "pending", transaction_id: "TFA-123" },
    { response_code: "00", status: "success", transaction_id: "TFA-123", disburse_tx_id: "OM123456", fees: "75", amount: "5000" },
  ];
  const provider = createPayDunyaPayoutProvider({
    ...config, fetchImpl: async () => ({ ok: true, json: async () => replies.shift() }),
  });
  assert.deepEqual(await provider.submitInvoice({ token: "TOKEN12345678", reference: "RT-2026-00000001" }), {
    status: "PENDING", transactionId: "TFA-123", providerReference: null,
  });
  assert.deepEqual(await provider.checkStatus({ token: "TOKEN12345678" }), {
    status: "SUCCESS", transactionId: "TFA-123", providerReference: "OM123456", fee: 75, amount: "5000",
  });
});

test("PayDunya : une erreur réseau n'est jamais retentée automatiquement", async () => {
  let calls = 0;
  const provider = createPayDunyaPayoutProvider({
    ...config, fetchImpl: async () => { calls += 1; throw new Error("network down"); },
  });
  await assert.rejects(provider.createInvoice({ phone: "+22370000001", amount: 5000 }), /network down/);
  assert.equal(calls, 1);
});

test("PayDunya : authentifie le callback par SHA-512 du Master Key", () => {
  const provider = createPayDunyaPayoutProvider({ ...config, fetchImpl: async () => ({ ok: true, json: async () => ({}) }) });
  const hash = createHash("sha512").update(config.masterKey).digest("hex");
  assert.equal(provider.verifyCallbackHash(hash), true);
  assert.equal(provider.verifyCallbackHash("0".repeat(128)), false);
  assert.equal(provider.verifyCallbackHash(""), false);
});
