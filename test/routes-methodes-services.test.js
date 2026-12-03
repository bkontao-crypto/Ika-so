// Régression : une route ne doit jamais appeler une méthode de service inexistante (500 ou action silencieusement ignorée).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { createServices } from "../server/services/index.js";
import { getConfig } from "../server/config.js";
import { createWhatsApp } from "../server/services/whatsapp.js";
import { createNotifier } from "../server/lib/notifier.js";

test("toutes les méthodes de services appelées par les routes existent", () => {
  const services = createServices({ db: { async query() { return []; } }, config: getConfig({ NODE_ENV: "test" }), sendSms: async () => {} });
  const dir = new URL("../server/routes/", import.meta.url);
  const missing = [];
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".js"))) {
    const src = readFileSync(new URL(file, dir), "utf8");
    const names = (src.match(/const \{([^}]+)\} = services;/)?.[1] ?? "").split(",").map((n) => n.trim().split(":")[0].trim()).filter(Boolean);
    for (const name of names) for (const m of src.matchAll(new RegExp(`(?<![\\w.])${name}\\.([A-Za-z_]+)\\(`, "g"))) {
      if (typeof services[name]?.[m[1]] !== "function") missing.push(`${file}: ${name}.${m[1]}()`);
    }
  }
  assert.deepEqual(missing, []);
});

test("whatsapp.listTemplates : demande les modèles du compte Business et refuse sans identifiant", async () => {
  const calls = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (url, opts) => { calls.push({ url, auth: opts.headers.Authorization }); return { ok: true, json: async () => ({ data: [{ name: "relance", status: "APPROVED" }] }) }; };
  try {
    const wa = createWhatsApp({ config: { whatsapp: { token: "T", phoneNumberId: "1", businessAccountId: "99" } } });
    assert.equal((await wa.listTemplates()).data[0].name, "relance");
    assert.match(calls[0].url, /\/99\/message_templates\?/);
    const sans = createWhatsApp({ config: { whatsapp: { token: "T", phoneNumberId: "1" } } });
    await assert.rejects(sans.listTemplates(), (e) => e.status === 503);
  } finally { globalThis.fetch = original; }
});

test("notification CRM_LEAD : e-mail seulement si activé, jamais de SMS", async () => {
  const sent = { email: [], sms: [] };
  const db = { async query() { return [{ email: "a@b.ml", email_enabled: true, sms_enabled: true, phone: "+22370000000", phone_verified_at: "x", phone_channel: "SMS" }]; } };
  const n = createNotifier({ db, config: {}, sendEmail: async (m) => sent.email.push(m), sendSms: async (...a) => sent.sms.push(a), logger: { warn() {} } });
  await n.deliver("u1", { kind: "CRM_LEAD", title: "Lead chaud" });
  assert.equal(sent.email.length, 1);
  assert.equal(sent.sms.length, 0);
});
