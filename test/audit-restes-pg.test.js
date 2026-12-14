// Audit du 13/12/2026 — restes : A-08 (ticket coupé par défaut), A-13 (échecs en base), A-14 (contrôle en base), A-23.
import test from "node:test";
import assert from "node:assert/strict";
import { pgSetup, skip } from "./helpers/pg-app.js";

test("A-13 : les échecs de connexion sont conservés en base et résistent au parallèle", { skip }, async (t) => {
  const s = await pgSetup(t);
  const user = await s.register();
  const login = (password, ip = "41.1.1.1") => s.client()("/api/auth/login", "POST", { identifier: user.email, password }, { "x-forwarded-for": ip });
  const burst = await Promise.all(Array.from({ length: 8 }, () => login("faux-mot-de-passe")));
  assert.equal(burst.filter((r) => r.status === 401).length, 5);
  assert.equal(burst.filter((r) => r.status === 429).length, 3);
  // La trace est en base : un redémarrage du serveur ne l'efface pas.
  assert.equal((await s.db.query("select count(*)::int as n from ika_login_failures"))[0].n, 5);
  assert.equal((await login("Motdepasse123")).status, 429);
  assert.equal((await login("Motdepasse123", "41.2.2.2")).status, 200);
  assert.equal((await s.db.query("select count(*)::int as n from ika_login_failures where key_hash like '%@%' or ip_hash like '41.%'"))[0].n, 0, "aucune donnée en clair");
});

test("A-14 : la base refuse un statut inconnu sans bloquer une ancienne ligne", { skip }, async (t) => {
  const s = await pgSetup(t);
  const { id } = await s.register();
  const insert = (status) => s.db.query("insert into ika_crm_leads (advertiser_id, status) values ($1, $2) returning id", [id, status]);
  await assert.rejects(insert("N_IMPORTE"), /statut de contact inconnu/);
  const [row] = await insert("NEW");
  await assert.rejects(s.db.query("update ika_crm_leads set status = 'N_IMPORTE' where id = $1", [row.id]), /statut de contact inconnu/);
  await s.db.query("alter table ika_crm_leads disable trigger ika_crm_lead_status_check");
  await s.db.query("update ika_crm_leads set status = 'ANCIEN' where id = $1", [row.id]);
  await s.db.query("alter table ika_crm_leads enable trigger ika_crm_lead_status_check");
  await s.db.query("update ika_crm_leads set status = status, notes = 'ok' where id = $1", [row.id]);
});

test("A-08 et A-23 : ticket Android coupé par défaut ; écrans communs sans refus", { skip }, async (t) => {
  const s = await pgSetup(t);
  const user = await s.register();
  const boss = await s.register({ role: "SUPERADMIN" });
  await s.db.query("update ika_profiles set superadmin_slot = 'PRINCIPAL' where user_id = $1", [boss.id]);
  const ticket = await s.services.accounts.issueLoginTicket(user.id);
  const before = (await s.db.query("select count(*)::int as n from ika_sessions"))[0].n;
  await s.client()(`/api/auth/app-handoff?ticket=${ticket}`, "GET", undefined, { "user-agent": "IkaSoApp/1.0.5" });
  assert.equal((await s.db.query("select count(*)::int as n from ika_sessions"))[0].n, before);
  assert.deepEqual((await user.call("/api/me/agency-subscription")).body, null);
  assert.deepEqual((await user.call("/api/me/campaigns")).body, []);
  const setting = await boss.call("/api/staff/superadmin-settings/main");
  assert.equal(setting.status, 200);
  assert.equal(setting.body.value, null);
});
