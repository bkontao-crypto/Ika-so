// Monetization Manager sur PostgreSQL + Express réels (cahier d'ordonnance du 28/11/2026, §3.4, §23, §26, §29.1).
// Base dédiée (créée puis supprimée) : les réglages sont globaux et ne doivent pas gêner les autres tests.
import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { readFile } from "node:fs/promises";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test d'intégration PostgreSQL ignoré.";

test("Monétisation : fermée par défaut à tous les niveaux, activation contrôlée, refus serveur, persistance et retour arrière", { skip }, async () => {
  assert.match(new URL(url).pathname, /test/i);
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const { createApp } = await import("../server/app.js");
  const { getConfig } = await import("../server/config.js");
  const { createServices } = await import("../server/services/index.js");
  const name = `ika_test_monetisation_${process.pid}`;
  const admin = createDb(url);
  await admin.query(`create database ${name}`);
  const target = new URL(url); target.pathname = `/${name}`;
  const db = createDb(target.href);
  let server;
  try {
    await migrate(db, () => {});
    const config = getConfig({ NODE_ENV: "test", DATABASE_URL: target.href, BOOTSTRAP_ADMIN: "true", PAYMENT_PROVIDER: "fake", PAYMENT_WEBHOOK_SECRET: "essai" });
    const build = () => createServices({ db, config, sendSms: async () => ({}) });
    const app = createApp({ services: build(), config, health: () => db.query("select 1") });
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
    const boss = await register("patron");
    const adminUser = await register("admin");
    const user = await register("membre");
    await db.query("update ika_profiles set staff_role = 'ADMIN' where user_id = $1", [adminUser.id]);

    // 1. Nouvelle installation : tout est fermé.
    const [{ n: modulesOn }] = await db.query("select count(*)::int as n from ika_monetization_modules where enabled");
    const [{ n: modulesAll }] = await db.query("select count(*)::int as n from ika_monetization_modules");
    const [{ n: rulesOn }] = await db.query("select count(*)::int as n from ika_monetization_account_rules where enabled");
    const [{ n: rulesAll }] = await db.query("select count(*)::int as n from ika_monetization_account_rules");
    assert.deepEqual([modulesAll, modulesOn, rulesAll, rulesOn], [12, 0, 84, 0]);
    assert.equal((await db.query("select 1 from ika_monetization_country_rules")).length, 0);
    const task016Products = await db.query("select code, active from ika_commercial_products where code like 'AGENCY_%' or code like 'SPONSOR_CAMPAIGN_%' order by code");
    assert.equal(task016Products.length, 7, "les produits TASK-016 sont préchargés au catalogue");
    assert.ok(task016Products.every((p) => p.active === false), "les produits TASK-016 restent désactivés par défaut");
    assert.equal((await db.query("select 1 from ika_superadmin_settings where key = 'monetization'")).length, 0);
    const first = (await call(boss.cookie, "/staff/economy/monetization")).body;
    assert.equal(first.enabled, false);
    assert.ok(first.modules.every((m) => m.enabled === false && Object.values(m.categories).every((v) => v === false)));
    assert.ok(first.categories.some((c) => c.key === "PRO_OWNER" && c.label === "Propriétaire professionnel"));

    // 2. Parcours historiques : offres actives et paiement en ligne ouvert, mais monétisation fermée → aucun achat, aucune offre.
    await db.query("update ika_offers set active = true, price_xof = 1000");
    assert.equal((await call(boss.cookie, "/staff/superadmin-settings/payments_policy", "PUT", { value: { onlineEnabled: true } })).status, 200);
    const premium = (await db.query("select code from ika_offers where kind = 'PREMIUM' limit 1"))[0].code;
    const boost = (await db.query("select code from ika_offers where kind = 'BOOST' limit 1"))[0].code;
    assert.deepEqual((await call(user.cookie, "/offers")).body.offers, []);
    const blocked = await call(user.cookie, "/payments/checkout", "POST", { offerCode: premium });
    assert.equal(blocked.status, 403);
    assert.match(blocked.body.error, /monétisation/);
    assert.equal((await call(user.cookie, "/payments/checkout", "POST", { offerCode: boost, listingId: "x", priceXof: 1 })).status, 403, "appel API direct refusé, prix client ignoré");

    // 3. Permissions : un administrateur ne touche pas aux réglages globaux ; un membre non plus ; la permission n'est pas délégable.
    for (const who of [adminUser, user]) {
      assert.equal((await call(who.cookie, "/staff/economy/monetization")).status, 403);
      assert.equal((await call(who.cookie, "/staff/economy/monetization/global", "PUT", { enabled: true, confirm: true })).status, 403);
      assert.equal((await call(who.cookie, "/staff/economy/monetization/modules/SPONSORED", "PUT", { enabled: true, confirm: true })).status, 403);
      assert.equal((await call(who.cookie, "/staff/economy/products")).status, 403);
    }
    await assert.rejects(db.query("insert into ika_user_permissions (user_id, permission_code, granted_by, reason) values ($1, 'economie.modules', $2, 'essai')", [adminUser.id, boss.id]));

    // 4. Activation : confirmation explicite obligatoire, puis journalisée.
    assert.equal((await call(boss.cookie, "/staff/economy/monetization/global", "PUT", { enabled: true })).status, 400);
    assert.equal((await call(boss.cookie, "/staff/economy/monetization/global", "PUT", { enabled: "oui", confirm: true })).status, 400);
    const econ = async (path, body) => { const r = await call(boss.cookie, `/staff/economy/monetization${path}`, "PUT", body); assert.equal(r.status, 200, `${path} ${JSON.stringify(r.body)}`); return r.body; };
    assert.equal((await econ("/global", { enabled: true, confirm: true })).changed, true);
    assert.equal((await econ("/global", { enabled: true, confirm: true })).changed, false);
    assert.equal((await call(boss.cookie, "/staff/economy/monetization/modules/INCONNU", "PUT", { enabled: true, confirm: true })).status, 404);
    assert.equal((await call(boss.cookie, "/staff/economy/monetization/modules/SPONSORED/categories/INCONNUE", "PUT", { enabled: true, confirm: true })).status, 404);

    // Général seul : toujours refusé (module fermé).
    assert.equal((await call(user.cookie, "/payments/checkout", "POST", { offerCode: boost, listingId: "x" })).status, 403);
    await econ("/modules/SPONSORED", { enabled: true, confirm: true });
    // Module ouvert, catégorie fermée : refusé.
    const cat = await call(user.cookie, "/payments/checkout", "POST", { offerCode: boost, listingId: "x" });
    assert.equal(cat.status, 403);
    assert.match(cat.body.error, /type de compte/);
    await econ("/modules/SPONSORED/categories/STANDARD", { enabled: true, confirm: true });
    // Tout est ouvert pour la mise à la une : la demande passe le Monetization Manager (l'annonce inexistante est refusée ensuite).
    assert.equal((await call(user.cookie, "/payments/checkout", "POST", { offerCode: boost, listingId: "x" })).status, 404);
    // Le Premium garde son propre interrupteur (décision A) : toujours refusé.
    assert.equal((await call(user.cookie, "/payments/checkout", "POST", { offerCode: premium })).status, 403);
    assert.deepEqual([...new Set((await call(user.cookie, "/offers")).body.offers.map((o) => o.kind))], ["BOOST"]);
    const history = (await call(boss.cookie, "/staff/economy/monetization")).body.history;
    assert.ok(history.some((h) => h.target === "GLOBAL") && history.some((h) => h.target === "SPONSORED:STANDARD"));

    // 5. Redémarrage du serveur et réexécution de la migration : rien n'est réinitialisé, rien ne s'active seul.
    const restarted = build();
    assert.equal((await restarted.monetization.config()).modules.SPONSORED, true);
    assert.equal((await restarted.monetization.config()).modules.SUBSCRIPTIONS, false);
    await db.query(await readFile(new URL("../migrations/098_monetisation_configuration.sql", import.meta.url), "utf8"));
    const cfg = await restarted.monetization.config();
    assert.equal(cfg.enabled, true);
    assert.equal(cfg.modules.SPONSORED, true);
    assert.equal(cfg.categories.SPONSORED.STANDARD, true);
    assert.equal(Object.values(cfg.modules).filter(Boolean).length, 1);

    // 6. Catalogue : produit créé inactif, prix serveur, devise du pays, activation confirmée, décision complète.
    const draft = { code: "PUB_PRO", name: "Publication professionnelle", module: "PUBLICATION", country: "ML", currency: "XOF", pricingMode: "FIXED", amount: 2500, durationDays: 30, conditions: "Conditions v1" };
    assert.equal((await call(boss.cookie, "/staff/economy/products", "PUT", { ...draft, currency: "GNF" })).status, 400, "devise du pays imposée");
    const saved = await call(boss.cookie, "/staff/economy/products", "PUT", draft);
    assert.equal(saved.status, 200, JSON.stringify(saved.body));
    assert.equal(saved.body.active, false);
    assert.equal(saved.body.termsVersion, 1);
    assert.equal((await call(boss.cookie, "/staff/economy/products", "PUT", { ...draft, active: true })).body.active, false, "jamais activé à l'enregistrement");
    assert.equal((await call(boss.cookie, "/staff/economy/products/PUB_PRO/active", "PUT", { active: true })).status, 400);
    assert.equal((await call(boss.cookie, "/staff/economy/products/PUB_PRO/active", "PUT", { active: true, confirm: true })).status, 200);
    const sim = (body) => call(boss.cookie, "/staff/economy/monetization/simulate", "POST", { userId: user.id, module: "PUBLICATION", productCode: "PUB_PRO", country: "ML", ...body });
    assert.equal((await sim()).body.reason, "MODULE_OFF");
    await econ("/modules/PUBLICATION", { enabled: true, confirm: true });
    assert.equal((await sim()).body.reason, "CATEGORY_DENIED");
    // Propriétaire professionnel : catégorie propre, désactivée par défaut, activable seule.
    await db.query("update ika_profiles set display_role = 'Propriétaire professionnel' where user_id = $1", [user.id]);
    assert.deepEqual((await sim()).body.categories, ["PRO_OWNER"]);
    await econ("/modules/PUBLICATION/categories/STANDARD", { enabled: true, confirm: true });
    assert.equal((await sim()).body.reason, "CATEGORY_DENIED", "l'interrupteur « standard » n'ouvre pas le propriétaire professionnel");
    await econ("/modules/PUBLICATION/categories/PRO_OWNER", { enabled: true, confirm: true });
    assert.equal((await sim()).body.reason, "COUNTRY_DENIED");
    await econ("/modules/PUBLICATION/countries/ML", { enabled: true, confirm: true });
    const d = await restarted.monetization.check(user.id, { module: "PUBLICATION", productCode: "PUB_PRO", country: "ML", termsVersion: 1 });
    assert.equal(d.allowed, true);
    assert.equal(d.product.amount, 2500);
    assert.equal((await restarted.monetization.check(user.id, { module: "PUBLICATION", productCode: "PUB_PRO", country: "ML" })).reason, "TERMS_REQUIRED");
    // Changer le texte des conditions crée une nouvelle version : l'acceptation précédente ne vaut plus.
    assert.equal((await call(boss.cookie, "/staff/economy/products", "PUT", { ...draft, conditions: "Conditions v2" })).body.termsVersion, 2);
    assert.equal((await restarted.monetization.check(user.id, { module: "PUBLICATION", productCode: "PUB_PRO", country: "ML", termsVersion: 1 })).reason, "TERMS_REQUIRED");
    // Coupure immédiate : le général coupe tout.
    await econ("/global", { enabled: false });
    assert.equal((await restarted.monetization.check(user.id, { module: "PUBLICATION", productCode: "PUB_PRO", country: "ML", termsVersion: 2 })).reason, "GLOBAL_OFF");
    assert.equal((await call(user.cookie, "/payments/checkout", "POST", { offerCode: boost, listingId: "x" })).status, 403);

    // 7. Retour arrière dans l'ordre inverse des migrations : 113, 101, 100, puis 098.
    await db.query(await readFile(new URL("../scripts/rollback/113_agency_subscriptions_sponsoring_down.sql", import.meta.url), "utf8"));
    await db.query(await readFile(new URL("../scripts/rollback/101_commandes_paiements_down.sql", import.meta.url), "utf8"));
    // Du plus récent au plus ancien : la migration 100 (commandes) dépend du catalogue de 098.
    await db.query(await readFile(new URL("../scripts/rollback/100_commandes_down.sql", import.meta.url), "utf8"));
    await db.query(await readFile(new URL("../scripts/rollback/098_monetisation_configuration_down.sql", import.meta.url), "utf8"));
    assert.equal((await db.query("select to_regclass('ika_monetization_modules') as t"))[0].t, null);
    assert.deepEqual(await migrate(db, () => {}), ["098_monetisation_configuration.sql", "100_commandes.sql", "101_commandes_paiements.sql", "113_agency_subscriptions_sponsoring.sql"]);
    const fresh = await restarted.monetization.config();
    assert.equal(fresh.enabled, false);
    assert.ok(Object.values(fresh.modules).every((v) => v === false));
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
