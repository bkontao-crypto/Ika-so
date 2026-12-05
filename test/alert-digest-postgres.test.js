// Reprise de la file d'alertes : intégration PostgreSQL isolée, aucune base persistante.
import test from "node:test";
import assert from "node:assert/strict";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test d'intégration PostgreSQL ignoré.";

test("PostgreSQL : la file d'alertes survit à la suspension et se vide une seule fois à la reprise", { skip }, async () => {
  assert.match(new URL(url).pathname, /test/i, "la connexion doit cibler une base de test");
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const { createEngagement } = await import("../server/services/engagement.js");

  const name = `ika_test_alert_resume_${process.pid}`;
  const admin = createDb(url);
  await admin.query(`create database ${name}`);
  const target = new URL(url);
  target.pathname = `/${name}`;
  const db = createDb(target.href);
  try {
    await migrate(db, () => {});
    const userId = "alert_resume_user";
    const listingId = "alert_resume_listing";
    await db.query(
      "insert into ika_users (id, email, name, password_hash) values ($1,$2,$3,$4)",
      [userId, "alert-resume@test.local", "Compte test reprise", "hash-test-non-utilisable"],
    );
    await db.query("insert into ika_profiles (user_id, full_name) values ($1,$2)", [userId, "Compte test reprise"]);
    await db.query(
      `insert into ika_listings
        (id, owner_id, title, category, transaction_type, price, neighborhood, surface_label,
         description, image_url, status, owner_name, owner_phone, owner_role)
       values ($1,$2,$3,'Terrain','Vente',1000000,'Bamako','300 m²','Annonce de test','', 'PUBLISHED',$4,'00000000',$5)`,
      [listingId, userId, "Terrain test reprise", "Compte test reprise", "Propriétaire"],
    );
    await db.query("insert into ika_alert_prefs (user_id, mode) values ($1,'DAILY')", [userId]);
    await db.query(
      "insert into ika_alert_pending (user_id, listing_id, label) values ($1,$2,$3)",
      [userId, listingId, "Recherche Bamako"],
    );

    let enabled = false;
    const engagement = createEngagement({ db }, {}, { alertsEnabled: async () => enabled });

    assert.deepEqual(await engagement.flushDigests(), { sent: 0, suspended: true });
    assert.equal((await db.query("select count(*)::int as n from ika_alert_pending where user_id = $1", [userId]))[0].n, 1,
      "la suspension ne doit ni supprimer ni consommer l'élément");
    assert.equal((await db.query("select count(*)::int as n from ika_notifications where user_id = $1", [userId]))[0].n, 0);

    enabled = true;
    assert.deepEqual(await engagement.flushDigests(), { sent: 1 });
    assert.equal((await db.query("select count(*)::int as n from ika_alert_pending where user_id = $1", [userId]))[0].n, 0,
      "la reprise doit consommer la file dans la transaction");
    const delivered = await db.query(
      "select kind, title, body from ika_notifications where user_id = $1 and kind = 'SEARCH_DIGEST'",
      [userId],
    );
    assert.equal(delivered.length, 1, "une notification groupée doit être créée");
    assert.match(delivered[0].title, /Terrain test reprise/);

    assert.deepEqual(await engagement.flushDigests(), { sent: 0 });
    assert.equal((await db.query("select count(*)::int as n from ika_notifications where user_id = $1 and kind = 'SEARCH_DIGEST'", [userId]))[0].n, 1,
      "un second passage ne doit pas créer de doublon");
  } finally {
    await db.close();
    for (let attempt = 0; ; attempt += 1) {
      try { await admin.query(`drop database if exists ${name}`); break; }
      catch (error) {
        if (attempt >= 50) throw error;
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
    }
    await admin.close();
  }
});
