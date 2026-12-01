import test from "node:test";
import assert from "node:assert/strict";
import { getConfig } from "../server/config.js";

test("PayDunya PUSH : le mode test n'expose aucun endpoint de production", () => {
  const config = getConfig({
    NODE_ENV: "test",
    PAYDUNYA_MODE: "live",
    PAYDUNYA_PAYOUT_MASTER_KEY: "master",
    PAYDUNYA_PAYOUT_PRIVATE_KEY: "private",
    PAYDUNYA_PAYOUT_TOKEN: "token",
    PUBLIC_URL: "https://ika-so.example",
  });
  assert.equal(config.payments.paydunya.mode, "live");
  assert.equal(config.payments.paydunyaPayout.apiBaseUrl, "");
  assert.equal(config.payments.paydunyaPayout.masterKey, "master");
  assert.equal(config.payments.paydunyaPayout.callbackUrl, "https://ika-so.example/api/webhooks/paydunya/payouts");
});

test("PayDunya PUSH : seul PAYDUNYA_PAYOUT_MODE=live configure le endpoint dédié", () => {
  const config = getConfig({
    NODE_ENV: "test",
    PAYDUNYA_MODE: "test",
    PAYDUNYA_PAYOUT_MODE: "live",
    PAYDUNYA_PAYOUT_MASTER_KEY: "master",
    PAYDUNYA_PAYOUT_PRIVATE_KEY: "private",
    PAYDUNYA_PAYOUT_TOKEN: "token",
    PUBLIC_URL: "https://ika-so.example/",
  });
  assert.equal(config.payments.paydunya.mode, "test");
  assert.equal(config.payments.paydunyaPayout.apiBaseUrl, "https://app.paydunya.com/api/v2/disburse");
  assert.equal(config.payments.paydunyaPayout.callbackUrl, "https://ika-so.example/api/webhooks/paydunya/payouts");
});
