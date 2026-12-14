// Audit du 13/12/2026 — anomalies faibles : A-14, A-16, A-18, A-20, A-21, A-22, A-29, A-31.
import test from "node:test";
import assert from "node:assert/strict";
import { pgSetup, skip } from "./helpers/pg-app.js";

test("A-14, A-16, A-18, A-20, A-21, A-22, A-29, A-31 : les abus simples sont refusés", { skip }, async (t) => {
  const s = await pgSetup(t);
  const owner = await s.register({ phone: "+22376000001" });
  const visitor = await s.register({ phone: "+22376000002" });
  const boss = await s.register({ role: "SUPERADMIN" });
  await s.db.query("update ika_profiles set superadmin_slot = 'PRINCIPAL' where user_id = $1", [boss.id]);
  const listing = await s.publish(owner.id);
  const count = async (sql, params) => (await s.db.query(sql, params))[0].n;

  assert.equal((await owner.call("/api/me/crm/leads", "POST", { contactName: "A", status: "N_IMPORTE" })).status, 400);
  assert.deepEqual((await s.client()("/api/health")).body, { ok: true });
  assert.ok("providers" in (await boss.call("/api/health")).body);

  await owner.call("/api/me/crm/leads", "POST", { contactName: "Chaud", contactPhone: "+22376000009", contactEmail: "c@ex.ml", status: "NEGOTIATION", source: "WHATSAPP" });
  await s.db.query("update ika_crm_leads set score = 90, status = 'NEW' where advertiser_id = $1", [owner.id]);
  assert.ok((await owner.call("/api/me/crm/remind-hot", "POST", {})).body.reminded > 0);
  assert.equal((await owner.call("/api/me/crm/remind-hot", "POST", {})).body.reminded, 0);

  for (let i = 0; i < 2; i++) await visitor.call(`/api/listings/${listing}/report`, "POST", { reason: "Bien déjà vendu ou loué", details: "x" });
  const reports = await count("select count(*)::int as n from ika_reports where listing_id = $1", [listing]);
  assert.equal(reports, 1, "un seul signalement ouvert");

  const when = new Date(Date.now() + 3 * 86_400_000).toISOString();
  await Promise.all(Array.from({ length: 5 }, () => visitor.call(`/api/listings/${listing}/visit`, "POST", { proposedAt: when })));
  assert.equal(await count("select count(*)::int as n from ika_visit_requests where listing_id = $1", [listing]), 1);

  const featured = await Promise.all(Array.from({ length: 6 }, () => owner.call("/api/me/featured-requests", "POST", { listingId: listing })));
  assert.deepEqual(featured.map((r) => r.status).filter((x) => x >= 500), [], "A-29 : jamais d'erreur serveur");
  assert.equal(featured.filter((r) => r.status < 300).length, 1);

  await assert.rejects(s.services.payments.createOffer(boss.id, { code: "T1", label: "Test", price: 10.5 }), { status: 400 });
  await s.services.payments.createOffer(boss.id, { code: "T1", label: "Test", price: 100 });
  await assert.rejects(s.services.payments.createOffer(boss.id, { code: "T1", label: "Test", price: 100 }), { status: 409 });
  await assert.rejects(s.services.stats.saveLegalPages(boss.id, { mentions: true }), { status: 400 });
});
