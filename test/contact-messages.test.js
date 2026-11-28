// Formulaire de contact du bas de page : enregistrement pour le personnel + e-mail d'alerte optionnel.
import test from "node:test";
import assert from "node:assert/strict";
import { createContactMessages, CONTACT_BLOCK_ID } from "../server/services/contact-messages.js";

const make = ({ email = true, to = "equipe@exemple.ml", emailFails = false } = {}) => {
  const rows = []; const sent = []; const logs = [];
  const db = { async query(sql, p = []) { if (/^insert into ika_home_form_messages/.test(sql)) rows.push({ id: p[0], block_id: p[1], block_title: p[2], name: p[3], contact: p[4], message: p[5] }); return []; } };
  const sendEmail = email ? async (m) => { if (emailFails) throw new Error("panne"); sent.push(m); } : null;
  const contact = createContactMessages({ db, sendEmail, to, logger: { error: (...a) => logs.push(a) } });
  return { rows, sent, logs, contact };
};
const ok = { name: "Awa Traoré", phone: "+223 70 00 00 00", need: "Je cherche un bien", message: "Bonjour, je cherche un terrain." };

test("contact : enregistré dans la boîte du personnel et e-mail envoyé", async () => {
  const { contact, rows, sent } = make();
  assert.equal((await contact.submit(ok)).ok, true);
  assert.equal(rows.length, 1); assert.equal(rows[0].block_id, CONTACT_BLOCK_ID); assert.equal(rows[0].block_title, "Contact : Je cherche un bien");
  assert.equal(sent.length, 1); assert.equal(sent[0].to, "equipe@exemple.ml"); assert.match(sent[0].text, /Awa Traoré/);
});
test("contact : sans e-mail configuré ou sans destinataire, le message est quand même enregistré", async () => {
  const a = make({ email: false }); await a.contact.submit(ok); assert.equal(a.rows.length, 1);
  const b = make({ to: "" }); await b.contact.submit(ok); assert.equal(b.rows.length, 1); assert.equal(b.sent.length, 0);
});
test("contact : une panne d'e-mail ne fait pas perdre le message", async () => {
  const { contact, rows, logs } = make({ emailFails: true });
  assert.equal((await contact.submit(ok)).ok, true);
  assert.equal(rows.length, 1); assert.equal(logs.length, 1);
});
test("contact : robot (champ piège rempli) ignoré", async () => {
  const { contact, rows, sent } = make();
  assert.equal((await contact.submit({ ...ok, website: "http://spam.example" })).ok, true);
  assert.equal(rows.length, 0); assert.equal(sent.length, 0);
});
test("contact : données invalides refusées, besoin inconnu ramené à « Autre demande »", async () => {
  const { contact, rows } = make();
  const bad = (o, re) => assert.rejects(() => contact.submit({ ...ok, ...o }), re);
  await bad({ name: "" }, /nom/); await bad({ name: "x".repeat(81) }, /nom/);
  await bad({ phone: "abc" }, /téléphone/); await bad({ phone: "" }, /téléphone/);
  await bad({ message: "" }, /message/); await bad({ message: "x".repeat(1001) }, /message/);
  await contact.submit({ ...ok, need: "<script>" });
  assert.equal(rows[0].block_title, "Contact : Autre demande");
});
