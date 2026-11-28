// Corrections de l'audit d'audience (chemins, doublons, annonce inexistante, purge) sur PostgreSQL + Express réels.
// Base dédiée (créée puis supprimée) : le réglage est global et ne doit pas gêner les tests lancés en parallèle.
import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test d'intégration PostgreSQL ignoré.";

test("Audience : chemins normalisés, doublons et annonce inexistante ignorés, purge manuelle limitée aux anciennes lignes", { skip }, async () => {
  assert.match(new URL(url).pathname, /test/i);
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const { createApp } = await import("../server/app.js");
  const { getConfig } = await import("../server/config.js");
  const { createServices } = await import("../server/services/index.js");
  const name = `ika_test_audience_${process.pid}`;
  const admin = createDb(url);
  await admin.query(`create database ${name}`);
  const target = new URL(url); target.pathname = `/${name}`;
  const db = createDb(target.href);
  let server;
  try {
    await migrate(db, () => {});
    const config = getConfig({ NODE_ENV: "test", DATABASE_URL: target.href, BOOTSTRAP_ADMIN: "true" });
    const app = createApp({ services: createServices({ db, config, sendSms: async () => ({}) }), config, health: () => db.query("select 1") });
    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    const base = `http://127.0.0.1:${server.address().port}/api`;
    const call = async (cookie, path, method = "GET", body) => {
      const r = await fetch(base + path, { method, headers: { cookie, ...(body ? { "content-type": "application/json" } : {}) }, body: body && JSON.stringify(body) });
      const type = r.headers.get("content-type") ?? "";
      return { status: r.status, body: type.includes("json") ? await r.json() : await r.text(), cookie: r.headers.get("set-cookie")?.split(";")[0] };
    };
    const register = async (who) => {
      const r = await call("", "/auth/register", "POST", { name: `Essai ${who}`, email: `${who}@test.local`, password: "MotDePasse-Test-1", acceptTerms: true, dataConsent: "essential" });
      assert.equal(r.status, 201, JSON.stringify(r.body));
      const [row] = await db.query("select id from ika_users where email = $1", [`${who}@test.local`]);
      return { cookie: r.cookie, id: row.id };
    };
    const seller = await register("vendeur");
    await db.query("insert into ika_listings (id, owner_id, title, category, transaction_type, price, neighborhood, surface_label, description, image_url, owner_name, owner_phone, owner_role, status) values ('lst_essai', $1, 'Maison essai', 'Maison', 'Vente', 1000000, 'ACI 2000', '200 m²', 'Annonce d''essai', '/media/essai.jpg', 'Essai vendeur', '76000000', 'Propriétaire', 'PUBLISHED')", [seller.id]);
    await db.query("delete from ika_analytics_events");
    const rows = (type) => db.query("select page_path, listing_id, metadata from ika_analytics_events where event_type = $1 order by id", [type]);
    const settle = () => new Promise((resolve) => setTimeout(resolve, 600));

    for (const pagePath of ["/annonce/lst_essai", "/annonce/lst_essai", "/annonce/lst_essai", "/profil", "/identifiant-secret"]) assert.equal((await call("", "/e", "POST", { pagePath })).status, 204);
    await settle();
    assert.deepEqual((await rows("page_view")).map((r) => r.page_path).sort(), ["/annonce/:id", "/autre", "/profil"]);

    for (const [listing, seconds] of [["lst_essai", 12], ["lst_essai", 12], ["lst_essai", 12], ["lst_essai", 20], ["lst_inexistante", 12]]) assert.equal((await call("", `/listings/${listing}/dwell`, "POST", { seconds })).status, 204);
    await settle();
    assert.deepEqual((await rows("listing_dwell")).map((r) => [r.listing_id, r.metadata.seconds]), [["lst_essai", 12], ["lst_essai", 20]]);

    const { planAnalyticsPurge, applyAnalyticsPurge } = await import("../server/lib/retention.js");
    await db.query("insert into ika_analytics_events (event_id, event_type, occurred_at) select 'vieux-' || g, 'page_view', now() - interval '14 months' from generate_series(1, 7) g");
    const count = async () => (await db.query("select count(*)::int as n from ika_analytics_events"))[0].n;
    const before = await count();
    assert.equal(await planAnalyticsPurge(db, 12), 7);
    assert.equal(await count(), before, "la simulation ne supprime rien");
    assert.equal(await planAnalyticsPurge(db, 24), 0);
    await assert.rejects(() => applyAnalyticsPurge(db, undefined), /Durée en mois obligatoire/);
    assert.equal(await applyAnalyticsPurge(db, 12, { batch: 3 }), 7);
    assert.equal(await count(), before - 7, "les lignes récentes restent");
    assert.equal((await db.query("select note from ika_audit where action = 'RETENTION_PURGE'"))[0].note, "statistiques>12mois:7");
  } finally {
    server?.closeAllConnections?.();
    server?.close();
    await db.close();
    // Pas de « with (force) » : couper une connexion en cours de fermeture lève une erreur asynchrone. On attend qu'elles soient parties.
    for (let essai = 0; ; essai += 1) {
      try { await admin.query(`drop database if exists ${name}`); break; } catch (error) {
        if (essai >= 50) throw error;
        await new Promise((r) => setTimeout(r, 200));
      }
    }
    await admin.close();
  }
});
