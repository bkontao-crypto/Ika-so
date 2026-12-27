// Commandes commerciales sur PostgreSQL réel (Phase 2) : photographie du prix, refus du Monetization Manager, transitions, isolation, paiements, retour arrière.
import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { readFile } from "node:fs/promises";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test d'intégration PostgreSQL ignoré.";

test("Commandes : fermées par défaut, prix photographié, transitions serveur, isolation, paiement lié, retour arrière", { skip }, async () => {
  assert.match(new URL(url).pathname, /test/i);
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const { createApp } = await import("../server/app.js");
  const { getConfig } = await import("../server/config.js");
  const { createServices } = await import("../server/services/index.js");
  const name = `ika_test_commandes_${process.pid}`;
  const admin = createDb(url);
  await admin.query(`create database ${name}`);
  const target = new URL(url); target.pathname = `/${name}`;
  const db = createDb(target.href);
  let server;
  try {
    await migrate(db, () => {});
    const config = getConfig({ NODE_ENV: "test", DATABASE_URL: target.href, BOOTSTRAP_ADMIN: "true", PAYMENT_PROVIDER: "fake", PAYMENT_WEBHOOK_SECRET: "essai" });
    const services = createServices({ db, config, sendSms: async () => ({}) });
    const app = createApp({ services, config, health: () => db.query("select 1") });
    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    const base = `http://127.0.0.1:${server.address().port}/api`;
    const call = async (cookie, path, method = "GET", body) => {
      const r = await fetch(base + path, { method, headers: { cookie, ...(body ? { "content-type": "application/json" } : {}) }, body: body && JSON.stringify(body) });
      const type = r.headers.get("content-type") ?? "";
      return { status: r.status, body: type.includes("json") ? await r.json() : await r.text(), cookie: r.headers.get("set-cookie")?.split(";")[0] };
    };
    const register = async (who) => {
      const r = await call("", "/auth/register", "POST", { name: `Essai ${who}`, email: `${who}@test.local`, password: "MotDePasse-Test-1", acceptTerms: true, dataConsent: "essentiel" });
      assert.equal(r.status, 201, JSON.stringify(r.body));
      const [row] = await db.query("select id from ika_users where email = $1", [`${who}@test.local`]);
      return { cookie: r.cookie, id: row.id };
    };
    const boss = await register("patron");
    const user = await register("membre");
    const other = await register("autre");

    // 1. Migration : tables créées vides, paiements historiques inchangés (devise XOF, sans commande).
    assert.equal((await db.query("select 1 from ika_commercial_orders")).length, 0);
    const cols = await db.query("select column_name, column_default from information_schema.columns where table_name = 'ika_payments' and column_name in ('order_id', 'currency')");
    assert.equal(cols.length, 2);
    assert.match(cols.find((c) => c.column_name === "currency").column_default, /XOF/);

    // 2. Produit actif mais monétisation fermée : aucune commande possible.
    const econ = async (path, body) => { const r = await call(boss.cookie, `/staff/economy/monetization${path}`, "PUT", body); assert.equal(r.status, 200, `${path} ${JSON.stringify(r.body)}`); };
    const draft = { code: "PUB_PRO", name: "Publication professionnelle", module: "PUBLICATION", country: "ML", currency: "XOF", pricingMode: "FIXED", amount: 2500, durationDays: 30, conditions: "Conditions v1" };
    assert.equal((await call(boss.cookie, "/staff/economy/products", "PUT", draft)).status, 200);
    assert.equal((await call(boss.cookie, "/staff/economy/products/PUB_PRO/active", "PUT", { active: true, confirm: true })).status, 200);
    await assert.rejects(services.orders.createOrder(user.id, { productCode: "PUB_PRO", termsVersion: 1 }), (e) => e.status === 403);
    assert.equal((await db.query("select 1 from ika_commercial_orders")).length, 0);

    // 3. Ouverture complète : la commande est créée, sans conditions acceptées elle est refusée.
    await econ("/global", { enabled: true, confirm: true });
    await econ("/modules/PUBLICATION", { enabled: true, confirm: true });
    await econ("/modules/PUBLICATION/categories/STANDARD", { enabled: true, confirm: true });
    await econ("/modules/PUBLICATION/countries/ML", { enabled: true, confirm: true });
    await services.superadminSettings.set(boss.id, "payments_policy", { onlineEnabled: true });
    await assert.rejects(services.orders.createOrder(user.id, { productCode: "PUB_PRO" }), (e) => e.status === 403, "conditions non acceptées");
    await assert.rejects(services.orders.createOrder(user.id, { productCode: "INCONNU", termsVersion: 1 }), (e) => e.status === 404);
    await assert.rejects(services.orders.createOrder(user.id, { productCode: "PUB_PRO", quantity: 0, termsVersion: 1 }), (e) => e.status === 400);
    const order = await services.orders.createOrder(user.id, { productCode: "PUB_PRO", quantity: 2, termsVersion: 1 });
    assert.equal(order.status, "PENDING");
    assert.match(order.reference, /^CMD-\d{4}-\d{6}$/);
    assert.equal(order.total, 5000);
    assert.equal(order.currency, "XOF");
    assert.equal(order.items[0].unitAmount, 2500);

    // 4. Photographie : changer prix et conditions du produit ne touche pas la commande existante.
    assert.equal((await call(boss.cookie, "/staff/economy/products", "PUT", { ...draft, amount: 9000, conditions: "Conditions v2" })).status, 200);
    const kept = await services.orders.get(order.id, user.id);
    assert.equal(kept.total, 5000);
    assert.equal(kept.items[0].unitAmount, 2500);
    assert.equal(kept.items[0].conditions, "Conditions v1");
    assert.equal(kept.items[0].termsVersion, 1);

    // 5. Isolation : une commande d'autrui est introuvable.
    await assert.rejects(services.orders.get(order.id, other.id), (e) => e.status === 404);
    assert.equal((await services.orders.listMine(other.id)).length, 0);
    assert.equal((await services.orders.listMine(user.id)).length, 1);

    // 6. Transitions décidées par le serveur : saut interdit, double passage interdit, statut définitif.
    await assert.rejects(services.orders.transition(order.id, "ACTIVATED", user.id), (e) => e.status === 409, "jamais de service activé sans paiement");
    await assert.rejects(services.orders.transition(order.id, "N_IMPORTE_QUOI", user.id), (e) => e.status === 400);
    await assert.rejects(services.orders.transition("ord-inconnue", "CANCELLED", user.id), (e) => e.status === 404);
    assert.equal((await services.orders.transition(order.id, "PAYMENT_INITIATED", user.id)).status, "PAYMENT_INITIATED");
    const race = await Promise.allSettled([services.orders.transition(order.id, "PAID", null, "webhook A"), services.orders.transition(order.id, "PAID", null, "webhook B")]);
    assert.equal(race.filter((r) => r.status === "fulfilled").length, 1, "un seul des deux changements concurrents passe");
    assert.equal((await services.orders.get(order.id, user.id)).status, "PAID");
    assert.equal((await services.orders.transition(order.id, "REFUNDED", boss.id, "essai")).status, "REFUNDED");
    await assert.rejects(services.orders.transition(order.id, "PAID"), (e) => e.status === 409, "REFUNDED est définitif");
    const events = await db.query("select from_status, to_status from ika_order_events where order_id = $1 order by created_at, id", [order.id]);
    assert.equal(events.length, 4);
    assert.deepEqual(events.map((e) => e.to_status), ["PENDING", "PAYMENT_INITIATED", "PAID", "REFUNDED"]);

    // 7. Paiement lié à une commande : colonne utilisable, devise par défaut XOF, commande supprimée sans supprimer le paiement.
    const [offer] = await db.query("select code from ika_offers limit 1");
    const [listing] = await db.query("select id from ika_listings limit 1");
    if (listing) {
      await db.query("insert into ika_payments (id, user_id, listing_id, offer_code, days, amount_xof, provider, order_id) values ('pay-essai', $1, $2, $3, 7, 1000, 'fake', $4)", [user.id, listing.id, offer.code, order.id]);
      const [p] = await db.query("select currency, order_id from ika_payments where id = 'pay-essai'");
      assert.deepEqual([p.currency, p.order_id], ["XOF", order.id]);
      await db.query("delete from ika_commercial_orders where id = $1", [order.id]);
      assert.equal((await db.query("select order_id from ika_payments where id = 'pay-essai'"))[0].order_id, null);
    }

    // 8. Réexécution de la migration : sans effet ; retour arrière : tables et colonnes retirées, anciennes migrations intactes.
    await db.query(await readFile(new URL("../migrations/100_commandes.sql", import.meta.url), "utf8"));
    await db.query(await readFile(new URL("../migrations/101_commandes_paiements.sql", import.meta.url), "utf8"));
    await db.query(await readFile(new URL("../scripts/rollback/113_agency_subscriptions_sponsoring_down.sql", import.meta.url), "utf8"));
    await db.query(await readFile(new URL("../scripts/rollback/101_commandes_paiements_down.sql", import.meta.url), "utf8"));
    await db.query(await readFile(new URL("../scripts/rollback/100_commandes_down.sql", import.meta.url), "utf8"));
    assert.equal((await db.query("select 1 from information_schema.tables where table_name in ('ika_commercial_orders', 'ika_order_items', 'ika_order_events')")).length, 0);
    assert.equal((await db.query("select 1 from information_schema.columns where table_name = 'ika_payments' and column_name in ('order_id', 'currency')")).length, 0);
    assert.equal((await db.query("select 1 from ika_commercial_products where code = 'PUB_PRO'")).length, 1, "le catalogue de la Phase 1 reste");
  } finally {
    server?.closeAllConnections?.();
    server?.close();
    await db.close();
    for (let essai = 0; ; essai += 1) {
      try { await admin.query(`drop database if exists ${name}`); break; } catch (error) {
        if (essai >= 50) throw error;
        await new Promise((r) => setTimeout(r, 200));
      }
    }
    await admin.close();
  }
});
