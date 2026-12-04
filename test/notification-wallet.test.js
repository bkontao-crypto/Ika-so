import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createNotifier } from "../server/lib/notifier.js";
import { createNotificationBilling } from "../server/services/notification-billing.js";

const userRow = {
  email: "personne@example.ml",
  phone: "+22370000000",
  phone_verified_at: new Date(),
  phone_channel: "SMS",
  email_enabled: true,
  sms_enabled: true,
  whatsapp_enabled: true,
};

function makeNotifier({ billing, sendEmail = async () => undefined, sendSms = null } = {}) {
  const db = { async query(sql) {
    if (sql.includes("from ika_users u")) return [userRow];
    if (sql.includes("from ika_notify_prefs")) return [{ email_enabled: false, sms_enabled: false, whatsapp_enabled: false }];
    return [];
  }};
  return createNotifier({ db, config: { publicUrl: "https://ika-so.example" }, sendEmail, sendSms, billing, logger: { warn() {} } });
}

test("le solde disponible couvre le coût cumulé des canaux activés", async () => {
  let balanceXof = 100;
  const prices = [
    { channel: "EMAIL", price_xof: 10, enabled: true },
    { channel: "SMS", price_xof: 20, enabled: true },
    { channel: "WHATSAPP", price_xof: 30, enabled: true },
  ];
  const db = { async query(sql, params = []) {
    if (sql.includes("select channel, price_xof, enabled from ika_notification_prices where channel = any")) return prices.filter((p) => params[0].includes(p.channel));
    if (sql.includes("select balance_xof, reserved_xof from ika_notification_wallets")) return [{ balance_xof: balanceXof, reserved_xof: 20 }];
    return [];
  }};
  const billing = createNotificationBilling({ db });
  assert.equal(await billing.canChargeMany("u1", ["EMAIL", "SMS"]), true);
  balanceXof = 45;
  assert.equal(await billing.canChargeMany("u1", ["EMAIL", "SMS"]), false);
});

test("une notification externe sans crédit disponible n'est pas envoyée", async () => {
  let sends = 0;
  const billing = { async reserve() { return { reserved: false, reason: "SOLDE_INSUFFISANT" }; }, async settle() { assert.fail("aucune réservation à solder"); } };
  const notifier = makeNotifier({ billing, sendEmail: async () => { sends += 1; } });
  const result = await notifier.deliver("u1", { kind: "MESSAGE", title: "Nouveau message" });
  assert.deepEqual(result, {});
  assert.equal(sends, 0);
});

test("le portefeuille est débité uniquement après confirmation de l'envoi", async () => {
  const settled = [];
  const billing = {
    async reserve(userId, channel) { assert.equal(userId, "u1"); assert.equal(channel, "EMAIL"); return { reserved: true, id: "reservation-1" }; },
    async settle(id, sent) { settled.push([id, sent]); return true; },
  };
  const notifier = makeNotifier({ billing });
  const result = await notifier.deliver("u1", { kind: "MESSAGE", title: "Nouveau message" });
  assert.deepEqual(result, { email: true });
  assert.deepEqual(settled, [["reservation-1", true]]);
});

test("un échec fournisseur libère la réservation sans débiter le solde", async () => {
  const settled = [];
  const billing = {
    async reserve() { return { reserved: true, id: "reservation-2" }; },
    async settle(id, sent) { settled.push([id, sent]); return true; },
  };
  const notifier = makeNotifier({ billing, sendEmail: async () => { throw new Error("provider down"); } });
  const result = await notifier.deliver("u1", { kind: "MESSAGE", title: "Nouveau message" });
  assert.deepEqual(result, { error: true });
  assert.deepEqual(settled, [["reservation-2", false]]);
});

test("l'activation d'un canal payant exige un tarif actif et un solde suffisant", async () => {
  const billing = { async canChargeMany(_userId, channels) { assert.deepEqual(channels, ["EMAIL"]); return false; } };
  const notifier = makeNotifier({ billing });
  await assert.rejects(
    notifier.setPrefs("u1", { email: true, sms: false, whatsapp: false }),
    (error) => error.status === 409 && /portefeuille/i.test(error.message),
  );
});

test("une panne e-mail ne bloque pas un SMS autorisé et facturable", async () => {
  const settled = [];
  const billing = {
    async reserve(_userId, channel) { return { reserved: true, id: channel }; },
    async settle(id, sent) { settled.push([id, sent]); return true; },
  };
  const notifier = makeNotifier({
    billing,
    sendEmail: async () => { throw new Error("mail indisponible"); },
    sendSms: async () => undefined,
  });
  const result = await notifier.deliver("u1", { kind: "MESSAGE", title: "Nouveau message" });
  assert.deepEqual(result, { error: true, sms: true });
  assert.deepEqual(settled, [["EMAIL", false], ["SMS", true]]);
});

test("l'activation simultanée de plusieurs canaux vérifie le coût cumulé", async () => {
  let requested = [];
  const billing = { async canChargeMany(_userId, channels) { requested = channels; return false; } };
  const notifier = makeNotifier({ billing, sendSms: async () => undefined });
  await assert.rejects(
    notifier.setPrefs("u1", { email: true, sms: true, whatsapp: false }),
    (error) => error.status === 409,
  );
  assert.deepEqual(requested, ["EMAIL", "SMS"]);
});

test("la désactivation reste possible même sans crédit", async () => {
  let checked = 0;
  const db = { async query(sql) {
    if (sql.includes("from ika_notify_prefs")) return [{ email_enabled: true, sms_enabled: false, whatsapp_enabled: false }];
    return [];
  }};
  const billing = { async canChargeMany() { checked += 1; return false; }, async wallet() { return { balanceXof: 0, reservedXof: 0, availableXof: 0, prices: [], history: [] }; } };
  const notifier = createNotifier({ db, config: {}, billing });
  await notifier.setPrefs("u1", { email: false, sms: false, whatsapp: false });
  assert.equal(checked, 0);
});

test("la migration crée les trois canaux désactivés par défaut et un journal append-only", () => {
  const sql = readFileSync(new URL("../migrations/123_notification_wallet.sql", import.meta.url), "utf8");
  assert.match(sql, /ika_notification_wallets/);
  assert.match(sql, /ika_notification_prices/);
  assert.match(sql, /\('EMAIL', 0, false\), \('SMS', 0, false\), \('WHATSAPP', 0, false\)/);
  assert.match(sql, /ika_notification_ledger_guard/);
  assert.match(sql, /NOTIFICATION_CREDIT/);
});
