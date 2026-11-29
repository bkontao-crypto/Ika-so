// Phase 3 (cahier d'ordonnance du 28/11/2026, §5 et §6) sur PostgreSQL + Express réels : une commande payée active le service EXISTANT
// (mise à la une, statut Premium), un remboursement le retire, l'échéance la fait passer « Service expiré ». Fournisseur d'essai signé.
import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { sign } from "../server/payments/providers.js";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test d'intégration PostgreSQL ignoré.";
const SECRET = "essai-activateurs";

test("Activateurs : sponsoring et abonnement activés au paiement confirmé, retirés au remboursement, expirés à l'échéance", { skip }, async () => {
  assert.match(new URL(url).pathname, /test/i);
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const { createApp } = await import("../server/app.js");
  const { getConfig } = await import("../server/config.js");
  const { createServices } = await import("../server/services/index.js");
  const name = `ika_test_activateurs_${process.pid}`;
  const admin = createDb(url);
  await admin.query(`create database ${name}`);
  const target = new URL(url); target.pathname = `/${name}`;
  const db = createDb(target.href);
  let server;
  try {
    await migrate(db, () => {});
    const config = getConfig({ NODE_ENV: "test", DATABASE_URL: target.href, BOOTSTRAP_ADMIN: "true", PAYMENT_PROVIDER: "fake", PAYMENT_WEBHOOK_SECRET: SECRET });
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
    const ok = async (pending, status = 200) => { const r = await pending; assert.equal(r.status, status, JSON.stringify(r.body)); return r.body; };
    const register = async (who) => {
      const r = await call("", "/auth/register", "POST", { name: `Essai ${who}`, email: `${who}@test.local`, password: "MotDePasse-Test-1", acceptTerms: true, dataConsent: "essential" });
      assert.equal(r.status, 201, JSON.stringify(r.body));
      const [row] = await db.query("select id from ika_users where email = $1", [`${who}@test.local`]);
      return { cookie: r.cookie, id: row.id };
    };
    const boss = await register("patron");
    const seller = await register("vendeur");
    const other = await register("autre");
    const econ = (path, body) => ok(call(boss.cookie, `/staff/economy/monetization${path}`, "PUT", body));
    const product = async (body) => { await ok(call(boss.cookie, "/staff/economy/products", "PUT", body)); await ok(call(boss.cookie, `/staff/economy/products/${body.code}/active`, "PUT", { active: true, confirm: true })); };
    const openModule = async (m) => { await econ(`/modules/${m}`, { enabled: true, confirm: true }); await econ(`/modules/${m}/categories/STANDARD`, { enabled: true, confirm: true }); await econ(`/modules/${m}/countries/ML`, { enabled: true, confirm: true }); };
    const listing = async (id, owner, status = "PUBLISHED") => db.query(
      `insert into ika_listings (id, owner_id, title, category, transaction_type, price, neighborhood, surface_label, description, image_url, owner_name, owner_phone, owner_role, status)
       values ($1, $2, 'Maison essai', 'Maison', 'Vente', 1000000, 'ACI 2000', '200 m²', 'Annonce d''essai', '/media/essai.jpg', 'Essai', '76000000', 'Propriétaire', $3)`, [id, owner, status]);
    const payAndConfirm = async (who, orderId, amount, eventId) => {
      const pay = await ok(call(who.cookie, `/orders/${orderId}/pay`, "POST", {}));
      const [p] = await db.query("select provider_ref from ika_payments where id = $1", [pay.payment.id]);
      const raw = JSON.stringify({ eventId, providerRef: p.provider_ref, status: "PAID", amountXof: amount });
      const r = await fetch(`${base}/payments/webhook`, { method: "POST", headers: { "content-type": "application/json", "x-ika-signature": sign(SECRET, raw) }, body: raw });
      assert.equal(r.status, 200);
      return pay.payment.id;
    };
    const orderRow = async (id) => (await db.query("select status, expires_at, activated_at from ika_commercial_orders where id = $1", [id]))[0];
    const daysLeft = (d) => Math.round((new Date(d) - Date.now()) / 86_400_000);

    await listing("lst_vendeur", seller.id);
    await listing("lst_brouillon", seller.id, "PENDING");
    await listing("lst_autre", other.id);
    await product({ code: "SPON_7J", name: "Mise en avant 7 jours", module: "SPONSORED", country: "ML", currency: "XOF", pricingMode: "FIXED", amount: 2000, durationDays: 7 });
    await product({ code: "ABO_MOIS", name: "Abonnement mensuel", module: "SUBSCRIPTIONS", country: "ML", currency: "XOF", pricingMode: "PER_PERIOD", amount: 5000, durationDays: 30 });

    // 1. Tout fermé par défaut : catalogue vide, commande refusée.
    assert.deepEqual(await ok(call(seller.cookie, "/orders/catalog/SPONSORED")), []);
    assert.equal((await call(seller.cookie, "/orders", "POST", { productCode: "SPON_7J", termsVersion: 0, target: { type: "listing", id: "lst_vendeur" } })).status, 403);

    await econ("/global", { enabled: true, confirm: true });
    await openModule("SPONSORED");
    await openModule("SUBSCRIPTIONS");
    await ok(call(boss.cookie, "/staff/superadmin-settings/payments_policy", "PUT", { value: { onlineEnabled: true } }));
    const catalog = await ok(call(seller.cookie, "/orders/catalog/SPONSORED?country=ML"));
    assert.deepEqual(catalog.map((p) => [p.code, p.amount, p.durationDays]), [["SPON_7J", 2000, 7]], "seuls les produits du module, prix lu en base");

    // 2. Sponsoring : cible obligatoire, annonce du demandeur, publiée et visible.
    const sponsor = (who, id) => call(who.cookie, "/orders", "POST", { productCode: "SPON_7J", termsVersion: 0, ...(id ? { target: { type: "listing", id } } : {}) });
    assert.equal((await sponsor(seller)).status, 400);
    assert.equal((await sponsor(seller, "lst_autre")).status, 404, "annonce d'autrui");
    assert.equal((await sponsor(seller, "lst_brouillon")).status, 400, "annonce non publiée");
    const s1 = await ok(sponsor(seller, "lst_vendeur"), 201);
    assert.equal((await db.query("select featured_until from ika_listings where id = 'lst_vendeur'"))[0].featured_until, null, "rien avant paiement");

    // 3. Paiement confirmé par le fournisseur : mise à la une de 7 jours, commande « Service activé » avec échéance, aucun badge de vérification.
    const before = (await db.query("select * from ika_listings where id = 'lst_vendeur'"))[0];
    const pay1 = await payAndConfirm(seller, s1.id, 2000, "s1");
    const after = (await db.query("select * from ika_listings where id = 'lst_vendeur'"))[0];
    assert.equal(daysLeft(after.featured_until), 7);
    for (const k of Object.keys(before)) if (/verif|trust|badge|certif/i.test(k)) assert.deepEqual(after[k], before[k], `${k} inchangé`);
    const r1 = await orderRow(s1.id);
    assert.equal(r1.status, "ACTIVATED");
    assert.equal(daysLeft(r1.expires_at), 7);

    // 4. Prolongation : une seconde commande s'ajoute à la durée restante.
    const s2 = await ok(sponsor(seller, "lst_vendeur"), 201);
    await payAndConfirm(seller, s2.id, 2000, "s2");
    assert.equal(daysLeft((await db.query("select featured_until from ika_listings where id = 'lst_vendeur'"))[0].featured_until), 14);

    // 5. Remboursement de la première : ses 7 jours seulement sont retirés ; commande « Remboursée ».
    await ok(call(boss.cookie, `/staff/payments/${pay1}/refund`, "POST", { reason: "Geste commercial" }));
    assert.equal(daysLeft((await db.query("select featured_until from ika_listings where id = 'lst_vendeur'"))[0].featured_until), 7);
    assert.equal((await orderRow(s1.id)).status, "REFUNDED");

    // 6. Plafond des places « à la une » (réglage existant) : refus quand il est atteint, prolongation toujours possible.
    await db.query("insert into ika_settings (key, value) values ('featured_max', '1') on conflict (key) do update set value = '1'");
    await listing("lst_vendeur2", seller.id);
    assert.equal((await sponsor(seller, "lst_vendeur2")).status, 409);
    assert.equal((await sponsor(seller, "lst_vendeur")).status, 201, "l'annonce déjà à la une peut être prolongée");
    await db.query("update ika_settings set value = '6' where key = 'featured_max'");

    // 7. Abonnement : statut Premium du compte pour 30 jours, trace dans l'historique Premium ; refusé si le module Premium est coupé.
    assert.equal((await call(seller.cookie, "/orders", "POST", { productCode: "ABO_MOIS", termsVersion: 0, target: { type: "listing", id: "lst_vendeur" } })).status, 400);
    const a1 = await ok(call(seller.cookie, "/orders", "POST", { productCode: "ABO_MOIS", termsVersion: 0 }), 201);
    const payA = await payAndConfirm(seller, a1.id, 5000, "a1");
    assert.equal(daysLeft((await db.query("select premium_until from ika_profiles where user_id = $1", [seller.id]))[0].premium_until), 30);
    assert.equal((await db.query("select 1 from ika_premium_grants where user_id = $1 and payment_id = $2", [seller.id, payA])).length, 1);
    assert.equal((await orderRow(a1.id)).status, "ACTIVATED");
    await ok(call(boss.cookie, `/staff/payments/${payA}/refund`, "POST", { reason: "Résiliation" }));
    assert.equal((await db.query("select premium_until from ika_profiles where user_id = $1", [seller.id]))[0].premium_until, null);
    assert.equal((await db.query("select 1 from ika_premium_grants where user_id = $1", [seller.id])).length, 0);
    const setModules = (modules) => ok(call(boss.cookie, "/staff/superadmin-settings/main", "PUT", { value: { modules } }));
    await setModules({ premium: false });
    assert.equal((await call(other.cookie, "/orders", "POST", { productCode: "ABO_MOIS", termsVersion: 0 })).status, 403, "module Premium coupé");
    await setModules({ premium: true });

    // 8. Échéance : « Service activé » → « Service expiré », une seule fois.
    await db.query("update ika_commercial_orders set expires_at = now() - interval '1 minute' where id = $1", [s2.id]);
    assert.equal(await services.orders.expireDue(), 1);
    assert.equal(await services.orders.expireDue(), 0);
    assert.equal((await orderRow(s2.id)).status, "EXPIRED");
    const last = await db.query("select to_status, note from ika_order_events where order_id = $1 order by created_at desc, id desc limit 1", [s2.id]);
    assert.deepEqual([last[0].to_status, last[0].note], ["EXPIRED", "Système : échéance atteinte"]);

    // 9. Module coupé après la commande : le paiement est refusé, aucune demande de paiement créée.
    const s3 = await ok(sponsor(other, "lst_autre"), 201);
    await econ("/modules/SPONSORED", { enabled: false });
    assert.equal((await call(other.cookie, `/orders/${s3.id}/pay`, "POST", {})).status, 403);
    assert.equal((await db.query("select 1 from ika_payments where order_id = $1", [s3.id])).length, 0);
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
