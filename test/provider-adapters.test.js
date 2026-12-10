// Adaptateurs de fournisseurs (paiement, SMS, WhatsApp) : structure, configuration, validations,
// erreurs réseau / délais / réponses inattendues. AUCUN accès réseau réel : tout passe par un faux `fetch`.
import test from "node:test";
import assert from "node:assert/strict";
import { request, requestJson, ProviderError, PROVIDER_CODES, isRetryableStatus } from "../server/lib/http-client.js";
import { normalizeRecipient, validateMessageBody, validateAmountXof, SMS_MAX_LENGTH } from "../server/lib/provider-validation.js";
import { createSmsSender, SMS_FAILURE_MESSAGE } from "../server/lib/sms.js";
import { createWhatsApp } from "../server/services/whatsapp.js";
import { getConfig, smsConfigured, whatsappConfigured } from "../server/config.js";
import { selectProvider, describePaymentProviders, PAYMENT_PROVIDERS } from "../server/payments/providers.js";

const jsonResponse = (data, { ok = true, status = 200 } = {}) => ({
  ok,
  status,
  async text() { return JSON.stringify(data); },
});

const textResponse = (text, { ok = true, status = 200 } = {}) => ({
  ok,
  status,
  async text() { return text; },
});

// ---------------------------------------------------------------- client HTTP

test("http-client : une réponse JSON valide est renvoyée telle quelle", async () => {
  const out = await request("https://api.test/x", { fetchImpl: async () => jsonResponse({ a: 1 }) });
  assert.deepEqual(out.data, { a: 1 });
  assert.equal(out.ok, true);
});

test("http-client : une panne réseau devient PROVIDER_NETWORK avec un message lisible", async () => {
  const error = await request("https://api.test/x", {
    retries: 0,
    fetchImpl: async () => { throw new TypeError("fetch failed"); },
  }).catch((e) => e);
  assert.ok(error instanceof ProviderError);
  assert.equal(error.code, PROVIDER_CODES.NETWORK);
  assert.match(error.message, /injoignable/);
  assert.equal(error.retryable, true);
});

test("http-client : un délai dépassé devient PROVIDER_TIMEOUT", async () => {
  const error = await request("https://api.test/x", {
    retries: 0,
    fetchImpl: async () => { const e = new Error("aborted"); e.name = "TimeoutError"; throw e; },
  }).catch((e) => e);
  assert.equal(error.code, PROVIDER_CODES.TIMEOUT);
  assert.match(error.message, /ne répond pas/);
});

test("http-client : un 4xx n'est pas rejoué, un 5xx l'est (GET seulement)", async () => {
  let calls = 0;
  const four = await request("https://api.test/x", {
    retries: 2,
    fetchImpl: async () => { calls += 1; return jsonResponse({}, { ok: false, status: 404 }); },
  }).catch((e) => e);
  assert.equal(four.code, PROVIDER_CODES.HTTP);
  assert.equal(four.status, 404);
  assert.equal(calls, 1, "un 404 ne doit pas être rejoué");

  calls = 0;
  const five = await request("https://api.test/x", {
    retries: 2,
    sleep: async () => {},
    fetchImpl: async () => { calls += 1; return jsonResponse({}, { ok: false, status: 503 }); },
  }).catch((e) => e);
  assert.equal(five.status, 503);
  assert.equal(calls, 3, "un 503 est rejoué jusqu'à épuisement");
});

test("http-client : un POST n'est JAMAIS rejoué (pas de double envoi)", async () => {
  let calls = 0;
  await request("https://api.test/x", {
    method: "POST",
    retries: 5,
    sleep: async () => {},
    fetchImpl: async () => { calls += 1; return jsonResponse({}, { ok: false, status: 503 }); },
  }).catch(() => {});
  assert.equal(calls, 1);
});

test("http-client : une réponse non JSON est refusée quand du JSON est attendu", async () => {
  const error = await request("https://api.test/x", {
    retries: 0,
    fetchImpl: async () => textResponse("<html>maintenance</html>"),
  }).catch((e) => e);
  assert.equal(error.code, PROVIDER_CODES.BAD_RESPONSE);
});

test("http-client : expectJson=false accepte une réponse vide (Twilio renvoie du JSON, mais on tolère)", async () => {
  const out = await request("https://api.test/x", {
    method: "POST",
    expectJson: false,
    fetchImpl: async () => textResponse(""),
  });
  assert.equal(out.ok, true);
});

test("http-client : requestJson sérialise le corps et pose les en-têtes JSON", async () => {
  let seen;
  await requestJson("https://api.test/x", {
    body: { a: 1 },
    fetchImpl: async (url, init) => { seen = init; return jsonResponse({}); },
  });
  assert.equal(seen.method, "POST");
  assert.equal(seen.headers["Content-Type"], "application/json");
  assert.equal(seen.body, '{"a":1}');
});

test("http-client : isRetryableStatus ne retient que 429 et 5xx", () => {
  assert.equal(isRetryableStatus(429), true);
  assert.equal(isRetryableStatus(500), true);
  assert.equal(isRetryableStatus(400), false);
  assert.equal(isRetryableStatus(404), false);
});

// ---------------------------------------------------------------- validations

test("validation : un numéro mal formé est refusé AVANT tout appel réseau", () => {
  assert.equal(normalizeRecipient("").ok, false);
  assert.equal(normalizeRecipient("abc").ok, false);
  assert.equal(normalizeRecipient("+223 70 11 22 33").digits, "22370112233");
  assert.equal(normalizeRecipient("70112233").e164, "+22370112233");
});

test("validation : un message vide ou trop long est refusé", () => {
  assert.equal(validateMessageBody("").ok, false);
  assert.equal(validateMessageBody("   ").ok, false);
  assert.equal(validateMessageBody("x".repeat(SMS_MAX_LENGTH + 1)).ok, false);
  assert.equal(validateMessageBody("x".repeat(SMS_MAX_LENGTH)).ok, true);
});

test("validation : un montant non entier, trop petit ou non multiple est refusé", () => {
  assert.equal(validateAmountXof(1000.5).ok, false);
  assert.equal(validateAmountXof(10).ok, false);
  assert.equal(validateAmountXof(1001, { multipleOf: 5 }).ok, false);
  assert.equal(validateAmountXof(1005, { multipleOf: 5 }).ok, true);
});

// ---------------------------------------------------------------- SMS

const smsEnv = { SMS_PROVIDER: "twilio", TWILIO_ACCOUNT_SID: "AC1", TWILIO_AUTH_TOKEN: "tok", TWILIO_FROM: "+22370000000" };

test("SMS Twilio : numéro normalisé, corps envoyé, aucun secret dans l'URL", async () => {
  let seen;
  const send = createSmsSender(getConfig(smsEnv), async (url, init) => { seen = { url, init }; return jsonResponse({ sid: "SM1" }); });
  await send("+223 70 11 22 33", "Votre code : 123456");
  assert.match(seen.url, /Accounts\/AC1\/Messages\.json$/);
  const body = new URLSearchParams(seen.init.body);
  assert.equal(body.get("To"), "+22370112233");
  assert.equal(body.get("Body"), "Votre code : 123456");
  assert.equal(seen.init.headers.Authorization.startsWith("Basic "), true);
});

test("SMS : un numéro invalide ne déclenche AUCUN appel réseau", async () => {
  let calls = 0;
  const send = createSmsSender(getConfig(smsEnv), async () => { calls += 1; return jsonResponse({}); });
  await assert.rejects(send("pas-un-numero", "x"), /invalide/);
  assert.equal(calls, 0);
});

test("SMS : panne réseau et refus fournisseur donnent le même message lisible, sans la clé", async () => {
  const network = createSmsSender(getConfig(smsEnv), async () => { throw new TypeError("fetch failed"); });
  await assert.rejects(network("+22370112233", "x"), (e) => e.message === SMS_FAILURE_MESSAGE && !e.message.includes("tok"));

  const refused = createSmsSender(getConfig(smsEnv), async () => jsonResponse({}, { ok: false, status: 401 }));
  await assert.rejects(refused("+22370112233", "x"), (e) => e.message === SMS_FAILURE_MESSAGE);
});

test("SMS : sans fournisseur complet, l'envoi est refusé et rien ne part", async () => {
  const config = getConfig({ SMS_PROVIDER: "twilio", TWILIO_ACCOUNT_SID: "AC1" });
  assert.equal(smsConfigured(config), false);
  await assert.rejects(createSmsSender(config)("+22370112233", "x"), /SMS non configuré/);
});

// ---------------------------------------------------------------- WhatsApp

const waConfig = { whatsapp: { token: "T", phoneNumberId: "PN1", apiVersion: "v21.0" } };
const wa = (over = {}) => createWhatsApp({ config: { whatsapp: { ...waConfig.whatsapp, ...over } }, logger: { error() {}, warn() {} } });

test("WhatsApp : sendText normalise le numéro et borne le corps", async () => {
  let seen;
  const service = createWhatsApp({
    config: waConfig,
    logger: { error() {} },
    fetchImpl: async (url, init) => { seen = { url, init }; return jsonResponse({ messages: [{ id: "wamid.1" }] }); },
  });
  await service.sendText("+223 70 11 22 33", "Bonjour");
  assert.match(seen.url, /\/PN1\/messages$/);
  const body = JSON.parse(seen.init.body);
  assert.equal(body.to, "22370112233");
  assert.equal(body.text.body, "Bonjour");
});

test("WhatsApp : un numéro invalide est refusé sans appel réseau", async () => {
  let calls = 0;
  const service = createWhatsApp({ config: waConfig, logger: { error() {} }, fetchImpl: async () => { calls += 1; return jsonResponse({}); } });
  await assert.rejects(service.sendText("xx", "Bonjour"), (e) => e.status === 400);
  assert.equal(calls, 0);
});

test("WhatsApp : non configuré = 503 explicite, jamais une erreur brute", async () => {
  const service = createWhatsApp({ config: { whatsapp: {} }, logger: { error() {} } });
  assert.equal(service.isConfigured(), false);
  await assert.rejects(service.sendText("+22370112233", "x"), (e) => e.status === 503 && /non configuré/.test(e.message));
});

test("WhatsApp : une panne réseau devient un message lisible et un statut exploitable", async () => {
  const service = createWhatsApp({
    config: waConfig,
    logger: { error() {} },
    fetchImpl: async () => { throw new TypeError("fetch failed"); },
  });
  await assert.rejects(service.sendText("+22370112233", "x"), (e) => /impossible|injoignable/.test(e.message) && e.status >= 500);
});

test("WhatsApp : un modèle absent est refusé proprement (503)", async () => {
  const service = createWhatsApp({ config: waConfig, logger: { error() {} }, fetchImpl: async () => jsonResponse({}) });
  await assert.rejects(service.sendTemplate("+22370112233", ""), (e) => e.status === 503);
});

test("WhatsApp : whatsappConfigured exige jeton ET numéro d'expédition", () => {
  assert.equal(whatsappConfigured({ whatsapp: { token: "T" } }), false);
  assert.equal(whatsappConfigured({ whatsapp: { phoneNumberId: "P" } }), false);
  assert.equal(whatsappConfigured({ whatsapp: { token: "T", phoneNumberId: "P" } }), true);
});

// ---------------------------------------------------------------- paiements

test("paiements : le registre décrit chaque fournisseur sans exposer de clé", () => {
  const described = describePaymentProviders(getConfig({}));
  assert.deepEqual(described.map((d) => d.provider).sort(), Object.keys(PAYMENT_PROVIDERS).sort());
  for (const entry of described) {
    assert.equal(entry.configured, false);
    assert.ok(entry.missing.length > 0);
    assert.equal(JSON.stringify(entry).includes("secret"), false);
  }
});

test("paiements : aucun fournisseur n'est actif sans ses clés", () => {
  assert.equal(selectProvider(getConfig({ PAYMENT_PROVIDER: "cinetpay", PUBLIC_URL: "https://ika.test" })), null);
  assert.equal(selectProvider(getConfig({ PAYMENT_PROVIDER: "paydunya", PUBLIC_URL: "https://ika.test" })), null);
});

test("paiements : un fournisseur complet est sélectionné, et seulement en https en production", () => {
  const env = { PAYMENT_PROVIDER: "cinetpay", CINETPAY_API_KEY: "k", CINETPAY_SITE_ID: "s", PUBLIC_URL: "https://ika.test" };
  assert.equal(selectProvider(getConfig(env)).name, "cinetpay");
  const prodHttp = { ...env, NODE_ENV: "production", PUBLIC_URL: "http://ika.test" };
  assert.equal(selectProvider(getConfig(prodHttp)), null, "http:// interdit en production");
});

test("paiements : le faux fournisseur est refusé en production", () => {
  const env = { PAYMENT_PROVIDER: "fake", PAYMENT_WEBHOOK_SECRET: "x".repeat(32), PUBLIC_URL: "https://ika.test" };
  assert.equal(selectProvider(getConfig(env)).name, "fake");
  assert.equal(selectProvider(getConfig({ ...env, NODE_ENV: "production" })), null);
});
