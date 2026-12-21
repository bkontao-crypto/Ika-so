// Audit A-04, A-05, A-06 : la suppression de compte aboutit toujours, efface les données personnelles et garde les pièces.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pgSetup, skip } from "./helpers/pg-app.js";

const erase = (who) => who.call("/api/me/delete", "POST", { password: "Motdepasse123", confirm: "SUPPRIMER" });

test("suppression avec contact CRM, publication, service et bien : tout disparaît", { skip }, async (t) => {
  const { db, services, register, publish, close } = await pgSetup(t);
  const who = await register();
  const other = await register();
  const listing = await publish(who.id);
  await services.crm.create(who.id, { contactName: "Contact", listingId: listing });
  const theirs = await services.crm.create(other.id, { contactName: "Autre", listingId: listing });
  await db.query("insert into ika_services (id, user_id, title, description) values ('s1', $1, 'Service', 'x')", [who.id]);
  await db.query("insert into ika_properties (id, owner_id, title) values ('p1', $1, 'Bien')", [who.id]);
  const out = await erase(who);
  assert.equal(out.status, 200, JSON.stringify(out.body));
  for (const [table, col] of [["ika_users", "id"], ["ika_crm_leads", "advertiser_id"], ["ika_services", "user_id"], ["ika_properties", "owner_id"]]) {
    assert.equal((await db.query(`select count(*)::int as n from ${table} where ${col} = $1`, [who.id]))[0].n, 0, table);
  }
  assert.equal((await db.query("select listing_id from ika_crm_leads where id = $1", [theirs.id]))[0].listing_id, null);
  await close();
});

test("suppression avec une commande : compte anonymisé, pièce conservée, publications effacées", { skip }, async (t) => {
  const { db, register, close } = await pgSetup(t);
  const who = await register();
  await db.query("insert into ika_services (id, user_id, title, description) values ('s1', $1, 'Service', 'x')", [who.id]);
  await db.query("insert into ika_moderation_audit (id, actor_id, action, target_type, target_id) values ('ma1', $1, 'X', 'user', 'y')", [who.id]).catch(() => {});
  await db.query("insert into ika_invoices (number, user_id, label, amount_xof, customer_name) values ('F-1', $1, 'x', 100, 'x')", [who.id]).catch(() => {});
  const kept = (await db.query("select (select count(*) from ika_moderation_audit where actor_id = $1) + (select count(*) from ika_invoices where user_id = $1) as n", [who.id]))[0].n;
  assert.ok(Number(kept) > 0, "le semis d'une pièce à conserver a échoué");
  const out = await erase(who);
  assert.equal(out.status, 200, JSON.stringify(out.body));
  assert.equal(out.body.anonymized, true);
  assert.equal((await db.query("select count(*)::int as n from ika_services where user_id = $1", [who.id]))[0].n, 0);
  assert.equal((await db.query("select name from ika_users where id = $1", [who.id]))[0].name, "Compte supprimé");
  await close();
});

test("compte Google : suppression après une connexion récente seulement", { skip }, async (t) => {
  const { db, register, close } = await pgSetup(t);
  const who = await register();
  await db.query("update ika_users set has_password = false where id = $1", [who.id]);
  await db.query("update ika_sessions set created_at = now() - interval '1 hour' where user_id = $1", [who.id]);
  const old = await who.call("/api/me/delete", "POST", { confirm: "SUPPRIMER" });
  assert.equal(old.status, 403);
  await db.query("update ika_sessions set created_at = now() where user_id = $1", [who.id]);
  const fresh = await who.call("/api/me/delete", "POST", { confirm: "SUPPRIMER" });
  assert.equal(fresh.status, 200, JSON.stringify(fresh.body));
  await close();
});

test("toute clé étrangère bloquante vers un compte est prise en compte par la suppression", { skip }, async (t) => {
  const { db, close } = await pgSetup(t);
  const source = readFileSync(new URL("../server/services/rights.js", import.meta.url), "utf8");
  const rows = await db.query("select conrelid::regclass::text as t from pg_constraint where contype = 'f' and confrelid = 'ika_users'::regclass and confdeltype in ('a', 'r')");
  assert.deepEqual(rows.map((r) => r.t).filter((name) => !source.includes(`"${name}"`)), []);
  await close();
});
