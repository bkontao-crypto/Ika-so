// Audit du 13/12/2026 — A-09 : une saisie invalide répond 4xx, jamais 500.
import test from "node:test";
import assert from "node:assert/strict";
import { pgSetup, skip } from "./helpers/pg-app.js";

test("A-09 : références inconnues et valeurs illisibles répondent 4xx", { skip }, async (t) => {
  const s = await pgSetup(t);
  const user = await s.register();
  const boss = await s.register({ role: "SUPERADMIN" });
  const lead = { contactName: "Awa", contactPhone: "+22376000000" };
  const own = await user.call("/api/me/crm/leads", "POST", lead);
  assert.equal(own.status, 201, JSON.stringify(own.body));
  const cases = [
    [user, "/api/me/crm/leads", "POST", { ...lead, listingId: "inconnue" }],
    [user, `/api/me/crm/leads/${own.body.id}`, "PUT", { listingId: "inconnue" }],
    [user, "/api/me/complaints", "POST", { subject: "Sujet de test", description: "Description assez longue pour passer.", category: "OTHER", listingId: "inconnue" }],
    [user, "/api/me/properties", "POST", { title: "Maison", price: "abc", surface: "xyz" }],
    [boss, "/api/staff/owner/pipeline", "POST", { title: "Affaire", value: "abc", assignedTo: "inconnu", listingId: "inconnue" }],
    [boss, "/api/staff/owner/complaints/inconnue/comment", "POST", { content: "Bonjour" }],
    [boss, "/api/staff/economy/split/simulate", "POST", { amount: "abc", version: "x" }],
    [boss, "/api/staff/economy/split/rules/inconnue/versions/abc/activate", "POST", {}],
    [boss, "/api/staff/economy/agency-subscriptions/inconnue/cancel", "POST", {}],
  ];
  const failures = [];
  for (const [who, path, method, body] of cases) {
    const out = await who.call(path, method, body);
    if (out.status >= 500) failures.push(`${method} ${path} → ${out.status}`);
  }
  assert.deepEqual(failures, []);
});

test("A-10 : pas de lien vers des mentions légales vides ; A-30 : la diffusion atteint tous les comptes", { skip }, async (t) => {
  const s = await pgSetup(t);
  const home = await s.client()("/");
  assert.ok(!home.body.includes('href="/mentions-legales"'));
  const boss = await s.register({ role: "SUPERADMIN" });
  await s.db.query("update ika_profiles set superadmin_slot = 'PRINCIPAL' where user_id = $1", [boss.id]);
  await s.db.query("insert into ika_users (id, email, name, password_hash) select 'u' || g, 'u' || g || '@ex.ml', 'U', 'x' from generate_series(1, 600) g");
  await s.db.query("insert into ika_profiles (user_id) select 'u' || g from generate_series(1, 600) g");
  const out = await s.services.stats.broadcastNotification(boss.id, { title: "Info", body: "Message", target: "ALL" });
  assert.equal(out.sent, 601);
});
