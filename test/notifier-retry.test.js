import test from "node:test";
import assert from "node:assert/strict";
import { createNotifier } from "../server/lib/notifier.js";

const row = {
  email: "member@example.test",
  phone: "+22376000000",
  phone_verified_at: new Date("2026-01-01T00:00:00Z"),
  phone_channel: "SMS",
  email_enabled: true,
  sms_enabled: true,
  whatsapp_enabled: false,
};
const makeDb = (value = row) => ({ query: async () => [value] });
const note = { kind: "MESSAGE", title: "Nouveau message", body: "Privé", link: "#/messages" };
const fixedNow = () => 10_000_000;

test("notifier: un échec e-mail libère la limite horaire pour permettre une nouvelle tentative", async () => {
  let attempts = 0;
  const notifier = createNotifier({
    db: makeDb({ ...row, sms_enabled: false }),
    config: { publicUrl: "https://ika.test" },
    now: fixedNow,
    sendEmail: async () => {
      attempts += 1;
      if (attempts === 1) throw new Error("provider unavailable");
    },
  });

  assert.deepEqual(await notifier.deliver("u-email", note), { error: true });
  assert.deepEqual(await notifier.deliver("u-email", note), { email: true });
  assert.deepEqual(await notifier.deliver("u-email", note), {});
  assert.equal(attempts, 2, "seul l'envoi réussi doit consommer la limite horaire");
});

test("notifier: un échec SMS libère sa réservation sans consommer le quota journalier", async () => {
  let attempts = 0;
  const notifier = createNotifier({
    db: makeDb({ ...row, email_enabled: false }),
    config: { publicUrl: "https://ika.test" },
    now: fixedNow,
    sendSms: async () => {
      attempts += 1;
      if (attempts === 1) throw new Error("provider unavailable");
    },
  });

  assert.deepEqual(await notifier.deliver("u-sms", note), { error: true });
  assert.deepEqual(await notifier.deliver("u-sms", note), { sms: true });
  for (let i = 0; i < 4; i += 1) assert.deepEqual(await notifier.deliver("u-sms", note), { sms: true });
  assert.deepEqual(await notifier.deliver("u-sms", note), {});
  assert.equal(attempts, 6, "un échec ne consomme pas l'un des cinq SMS autorisés");
});

test("notifier: l'e-mail MESSAGE utilise le vrai nom de marque et ne révèle jamais le corps privé", async () => {
  let delivered;
  const notifier = createNotifier({
    db: makeDb({ ...row, sms_enabled: false }),
    config: { publicUrl: "https://ika.test" },
    now: fixedNow,
    sendEmail: async (message) => { delivered = message; },
  });

  assert.deepEqual(await notifier.deliver("u-message", note), { email: true });
  assert.match(delivered.text, /Vous avez un nouveau message sur /);
  assert.equal(delivered.text.includes("${brand()}"), false);
  assert.equal(delivered.text.includes("Privé"), false);
});

test("notifier: une panne e-mail n'empêche pas le SMS et ne consomme que le quota du canal réussi", async () => {
  let emailAttempts = 0;
  let smsAttempts = 0;
  const notifier = createNotifier({
    db: makeDb(row),
    config: { publicUrl: "https://ika.test" },
    now: fixedNow,
    sendEmail: async () => {
      emailAttempts += 1;
      if (emailAttempts === 1) throw new Error("email indisponible");
    },
    sendSms: async () => { smsAttempts += 1; },
  });

  assert.deepEqual(await notifier.deliver("u-both", note), { sms: true, error: true });
  assert.deepEqual(await notifier.deliver("u-both", note), { email: true, sms: true });
  assert.equal(emailAttempts, 2, "l'e-mail en échec doit être retenté");
  assert.equal(smsAttempts, 2, "le canal SMS doit rester indépendant");
});

test("notifier: une erreur du réglage WhatsApp n'interrompt pas les autres canaux", async () => {
  let emailAttempts = 0;
  let smsAttempts = 0;
  const notifier = createNotifier({
    db: makeDb({ ...row, whatsapp_enabled: true }),
    config: { publicUrl: "https://ika.test" },
    now: fixedNow,
    sendEmail: async () => { emailAttempts += 1; },
    sendSms: async () => { smsAttempts += 1; },
    sendWhatsapp: async () => { throw new Error("ne doit pas être appelé"); },
    whatsappOn: async () => { throw new Error("réglage indisponible"); },
  });

  assert.deepEqual(await notifier.deliver("u-wa", { ...note, kind: "PREMIUM" }), {
    sms: true, error: true,
  });
  assert.equal(emailAttempts, 0, "la décision Premium n'utilise pas l'e-mail");
  assert.equal(smsAttempts, 1, "la panne WhatsApp ne doit pas interrompre le SMS");
});

test("notifier: les journaux d'échec ne révèlent ni numéro, ni e-mail, ni contenu privé", async () => {
  const logged = [];
  const notifier = createNotifier({
    db: makeDb({ ...row, sms_enabled: false }),
    config: { publicUrl: "https://ika.test" },
    now: fixedNow,
    logger: { warn: (...args) => logged.push(args) },
    sendEmail: async () => { throw new Error("échec pour member@example.test +22376000000 texte privé"); },
  });

  assert.deepEqual(await notifier.deliver("u-log", note), { error: true });
  assert.equal(logged.length, 1);
  assert.equal(logged[0][0], "alerte_email_echec");
  assert.deepEqual(logged[0][1], { error_code: "PROVIDER_ERROR" });
  assert.equal(JSON.stringify(logged).includes("member@example.test"), false);
  assert.equal(JSON.stringify(logged).includes("+22376000000"), false);
  assert.equal(JSON.stringify(logged).includes("texte privé"), false);
});

test("notifier: une panne du logger ne bloque pas les autres canaux", async () => {
  let smsAttempts = 0;
  const notifier = createNotifier({
    db: makeDb(row),
    config: { publicUrl: "https://ika.test" },
    now: fixedNow,
    logger: { warn() { throw new Error("logger indisponible"); } },
    sendEmail: async () => { throw new Error("email indisponible"); },
    sendSms: async () => { smsAttempts += 1; },
  });

  assert.deepEqual(await notifier.deliver("u-logger", note), { sms: true, error: true });
  assert.equal(smsAttempts, 1);
});

test("notifier: les liens internes absolus vers l'Owner Center sont conservés", async () => {
  let delivered;
  const notifier = createNotifier({
    db: makeDb({ ...row, sms_enabled: false }),
    config: { publicUrl: "https://ika.test/" },
    now: fixedNow,
    sendEmail: async (message) => { delivered = message; },
  });
  await notifier.deliver("u-owner-desk", { kind: "MESSAGE", title: "Nouveau message", body: "Privé", link: "/owner#/contacts-centralises" });
  assert.match(delivered.text, /https:\/\/ika\.test\/owner#\/contacts-centralises/);
  assert.doesNotMatch(delivered.text, /Privé/);
});
