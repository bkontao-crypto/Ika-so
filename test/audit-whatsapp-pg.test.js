// Audit A-01 / A-02 : envoi WhatsApp encadré et messages entrants jamais devinés entre comptes.
import test from "node:test";
import assert from "node:assert/strict";
import { pgSetup, skip } from "./helpers/pg-app.js";
import { createCrmWhatsApp } from "../server/services/crm-whatsapp.js";

test("WhatsApp annonceur : droits, interaction réelle, quota et rattachement", { skip }, async (t) => {
  const { db, services, user, publish, close } = await pgSetup(t);
  const sent = [];
  const whatsapp = { isConfigured: () => true, sendText: async (to) => { sent.push(to); return { messages: [{ id: "w" + sent.length + Math.random() }] }; }, sendTemplate: async () => ({}), listTemplates: async () => ({ data: [{ name: "a" }, { name: "b" }] }) };
  const wa = createCrmWhatsApp({ db, accounts: services.accounts, whatsapp, crm: services.crm, env: { WHATSAPP_CRM_DAILY_LIMIT: "3", WHATSAPP_CRM_TEMPLATES: "a" } });
  const owner = await user({ phone: "+22370000001" });
  const rival = await user({ phone: "+22370000002" });
  const visitor = await user({ phone: "+22370000003" });
  const lead = { contact_phone: "70000003" };

  await assert.rejects(wa.sendText(owner, lead, "x"), { status: 403 }); // aucune annonce en ligne
  const listing = await publish(owner);
  await assert.rejects(wa.sendText(owner, lead, "x"), { status: 403 }); // la personne n'a jamais contacté
  await db.query("insert into ika_contact_events (id, listing_id, user_id, kind) values ('ce1', $1, $2, 'CALL')", [listing, visitor]);
  const results = await Promise.allSettled(Array.from({ length: 8 }, () => wa.sendText(owner, lead, "bonjour")));
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 3);
  assert.ok(results.filter((r) => r.status === "rejected").every((r) => r.reason.status === 429));
  assert.deepEqual(await wa.listTemplates(owner), [{ name: "a" }]);
  await assert.rejects(wa.sendTemplate(owner, lead, "b"), { status: 403 });

  const mine = await services.crm.create(owner, { contactName: "V", contactPhone: "+223 70 00 00 03", status: "WON" });
  const theirs = await services.crm.create(rival, { contactName: "V", contactPhone: "+22370000003" });
  assert.equal(await wa.receive("22370000003", "secret"), true);
  const after = await services.crm.get(owner, mine.id);
  assert.match(after.notes, /secret/);
  assert.equal(after.status, "WON"); // jamais de recul
  assert.doesNotMatch((await services.crm.get(rival, theirs.id)).notes ?? "", /secret/);
  await db.query("insert into ika_whatsapp_messages (direction, phone_number, status, sent_by) values ('outbound', '22370000003', 'sent', $1)", [rival]);
  assert.equal(await wa.receive("22370000003", "autre"), false); // deux comptes : on ne devine pas
  await close();
});
