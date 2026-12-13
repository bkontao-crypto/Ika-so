// Audit A-28 / A-03 : plafond d'annonces sûr en parallèle ; recharge du portefeuille de notifications sur PostgreSQL réel.
import test from "node:test";
import assert from "node:assert/strict";
import { pgSetup, skip } from "./helpers/pg-app.js";

const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

test("plafond d'annonces : envois simultanés limités au quota", { skip }, async (t) => {
  const { db, register, close } = await pgSetup(t);
  const boss = await register({ role: "SUPERADMIN" });
  await db.query("update ika_profiles set superadmin_slot = 'PRINCIPAL' where user_id = $1", [boss.id]);
  const rules = await boss.call("/api/staff/rules", "PUT", { advertiserApplicationRequired: false, listingCapIndividual: 1 });
  assert.equal(rules.status, 200);
  const owner = await register({ phone: "+22370000001" });
  const quartiers = ["Badalabougou", "Kalaban Coura", "Sogoniko", "Niamakoro", "Magnambougou", "Faladié"];
  const out = await Promise.all(quartiers.map((neighborhood, i) => owner.call("/api/listings", "POST", {
    title: `Villa parallèle ${"abcdef"[i]} ${i}`, category: "Maison", transactionType: "Location", price: 100000 + i * 9000, neighborhood, surfaceLabel: "200 m²",
    description: `Annonce de test de concurrence numéro ${i} avec cour.`, imageUrls: [png], bedrooms: 3, bathrooms: 2, furnished: false, roadAccess: "Piste", declaredDocument: "Bail" })));
  assert.equal(out.filter((r) => r.status === 201).length, 1, JSON.stringify(out.map((r) => r.body)));
  assert.equal((await db.query("select count(*)::int as n from ika_listings where owner_id = $1", [owner.id]))[0].n, 1);
  await close();
});

test("recharge du portefeuille de notifications : la demande de paiement est créée", { skip }, async (t) => {
  const { db, services, user, register, close } = await pgSetup(t, { env: { PUBLIC_URL: "http://127.0.0.1" } });
  const boss = await register({ role: "SUPERADMIN" });
  await db.query("update ika_profiles set superadmin_slot = 'PRINCIPAL' where user_id = $1", [boss.id]);
  const policy = await boss.call("/api/staff/superadmin-settings/payments_policy", "PUT", { value: { onlineEnabled: true } });
  assert.equal(policy.status, 200, JSON.stringify(policy.body));
  const id = await user();
  const out = await services.payments.checkoutNotificationCredits(id, 5000);
  assert.ok(out.payment);
  const [row] = await db.query("select amount_xof, notification_credit_xof from ika_payments where user_id = $1", [id]);
  assert.equal(Number(row.amount_xof), 5000);
  assert.equal(Number(row.notification_credit_xof), 5000);
  await close();
});
