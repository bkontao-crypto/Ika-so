// TASK-016 : schéma PostgreSQL des abonnements agences et du sponsoring, avec rollback protégé.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test PostgreSQL TASK-016 ignoré.";

test("TASK-016 : migration 113, catalogues fermés par défaut et retour arrière sans données", { skip }, async () => {
  assert.match(new URL(url).pathname, /test/i);
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const name = `ika_test_task016_${process.pid}`;
  const admin = createDb(url);
  await admin.query(`create database ${name}`);
  const target = new URL(url); target.pathname = `/${name}`;
  const db = createDb(target.href);
  try {
    await migrate(db, () => {});
    const tables = await db.query(
      "select to_regclass('ika_agency_plans') as plans, to_regclass('ika_agency_subscriptions') as subscriptions, to_regclass('ika_agency_subscription_periods') as periods, to_regclass('ika_agency_subscription_events') as events",
    );
    for (const key of ["plans", "subscriptions", "periods", "events"]) assert.ok(tables[0][key], `table ${key} absente`);

    const plans = await db.query("select code, rank, product_code, active, benefits from ika_agency_plans order by rank");
    assert.deepEqual(plans.map((p) => [p.code, p.rank, p.product_code, p.active]), [
      ["STANDARD", 1, "AGENCY_STANDARD", false],
      ["PROFESSIONNELLE", 2, "AGENCY_PROFESSIONNELLE", false],
      ["ENTREPRISE", 3, "AGENCY_ENTREPRISE", false],
    ]);
    assert.ok(plans.every((p) => JSON.stringify(p.benefits) === "{}"));

    const products = await db.query(
      "select code, amount, duration_days, active from ika_commercial_products where code like 'AGENCY_%' or code like 'SPONSOR_CAMPAIGN_%' order by code",
    );
    assert.equal(products.length, 7);
    assert.ok(products.every((p) => p.active === false));
    assert.deepEqual(products.filter((p) => p.code.startsWith("SPONSOR")).map((p) => [p.duration_days, Number(p.amount)]).sort((a,b) => a[0]-b[0]), [
      [3, 1000], [7, 2000], [15, 3500], [30, 5000],
    ]);

    const [columns] = await db.query(
      "select count(*)::int as n from information_schema.columns where table_schema = current_schema() and ((table_name = 'ika_order_items' and column_name = 'duration_months') or (table_name = 'ika_campaigns' and column_name in ('sponsored_placement','sponsorship_order_id','impressions_count','last_shown_at','pause_started_at','paused_duration_ms')))",
    );
    assert.equal(columns.n, 7);
    const guards = await db.query(
      "select count(*)::int as n from pg_trigger where tgrelid = 'ika_agency_subscription_events'::regclass and not tgisinternal",
    );
    assert.equal(guards[0].n, 2, "le journal doit refuser UPDATE/DELETE et TRUNCATE");
    const pendingIndex = await db.query("select 1 from pg_indexes where indexname = 'ika_commercial_orders_campaign_pending_uq'");
    assert.equal(pendingIndex.length, 1, "une seule commande campagne doit pouvoir être en attente");

    // L'exécution répétée ne duplique ni les formules ni les produits.
    await migrate(db, () => {});
    assert.equal((await db.query("select count(*)::int as n from ika_agency_plans"))[0].n, 3);
    assert.equal((await db.query("select count(*)::int as n from ika_commercial_products where code like 'AGENCY_%' or code like 'SPONSOR_CAMPAIGN_%'"))[0].n, 7);

    // Le rollback 115 est réversible tant qu'aucun historique de pause n'a été enregistré.
    const rollbackPause = await readFile(new URL("../scripts/rollback/115_sponsored_campaign_pause_freeze_down.sql", import.meta.url), "utf8");
    await db.query(rollbackPause);
    assert.equal((await db.query("select count(*)::int as n from information_schema.columns where table_schema = current_schema() and table_name = 'ika_campaigns' and column_name in ('pause_started_at','paused_duration_ms')"))[0].n, 0);
    await migrate(db, () => {});
    assert.equal((await db.query("select count(*)::int as n from information_schema.columns where table_schema = current_schema() and table_name = 'ika_campaigns' and column_name in ('pause_started_at','paused_duration_ms')"))[0].n, 2);

    // Respecte l'ordre inverse des migrations : 114 avant 113.
    await db.query(rollbackPause);

    const rollback = await readFile(new URL("../scripts/rollback/113_agency_subscriptions_sponsoring_down.sql", import.meta.url), "utf8");
    await db.query(rollback);
    assert.equal((await db.query("select to_regclass('ika_agency_plans') as name"))[0].name, null);
    assert.equal((await db.query("select count(*)::int as n from ika_commercial_products where code like 'AGENCY_%' or code like 'SPONSOR_CAMPAIGN_%'"))[0].n, 0);
    assert.equal((await db.query("select count(*)::int as n from _migrations where name = '113_agency_subscriptions_sponsoring.sql'"))[0].n, 0);
    const removedPendingIndex = await db.query("select 1 from pg_indexes where indexname = 'ika_commercial_orders_campaign_pending_uq'");
    assert.equal(removedPendingIndex.length, 0, "le rollback doit retirer l'index de commande campagne");

    // La migration peut être rejouée après un rollback sans données métier.
    await migrate(db, () => {});
    assert.equal((await db.query("select count(*)::int as n from ika_agency_plans"))[0].n, 3);
  } finally {
    await db.close();
    for (let attempt = 0; ; attempt += 1) {
      const force = attempt >= 50 ? " with (force)" : "";
      try { await admin.query(`drop database if exists ${name}${force}`); break; }
      catch (error) { if (attempt >= 55) throw error; await new Promise((resolve) => setTimeout(resolve, 100)); }
    }
    await admin.close();
  }
});
