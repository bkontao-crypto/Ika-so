// Non-régression (29/11/2026) : les crédits d'un abonnement terminé ne comptent plus ; une commande impossible à activer est refusée avant paiement.
import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { sign } from "../server/payments/providers.js";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test d'intégration PostgreSQL ignoré.";
const SECRET = "essai-publication";

test("Formules : crédits d'abonnement limités à sa durée, commande trop grande refusée avant paiement", { skip }, async () => {
  assert.match(new URL(url).pathname, /test/i);
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const { createApp } = await import("../server/app.js");
  const { getConfig } = await import("../server/config.js");
  const { createServices } = await import("../server/services/index.js");
  const name = `ika_test_formules_defauts_${process.pid}`;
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

    const approve = (id) => ok(call(boss.cookie, `/staff/listings/${id}/decision`, "POST", { action: "APPROVE" }));
    const row = async (id) => (await db.query("select status, expires_at from ika_listings where id = $1", [id]))[0];
    const credits = () => db.query("select listing_id, period_ends_at from ika_publication_credits where user_id = $1 order by created_at, id", [seller.id]);
    let n = 0;
    const submit = () => { n += 1; return call(seller.cookie, "/listings", "POST", {
      title: `Maison essai publication ${n}`, description: `Description complète de l'annonce d'essai numéro ${n}, assez longue.`, category: "Terrain",
      transactionType: "Vente", roadAccess: "Goudronné", declaredDocument: "Titre Foncier", price: 1000000 * n, neighborhood: "ACI 2000", surfaceLabel: `${100 + n} m²`, surfaceM2: 100 + n, imageUrls: ["/media/essai.jpg"], fullName: "Essai vendeur", countryCode: "ML" }); };
    await db.query("update ika_profiles set phone = '+22376000001', phone_verified_at = now() where user_id = $1", [seller.id]);
    await ok(call(boss.cookie, "/staff/superadmin-settings/payments_policy", "PUT", { value: { onlineEnabled: true } }));
    await db.query("insert into ika_superadmin_settings (key, value) values ('account_rules', $1::jsonb) on conflict (key) do update set value = excluded.value", [JSON.stringify({ listingCapIndividual: 1, listingCapAgency: 1, advertiserApplicationRequired: false })]);
    await product({ code: "PUB_30J", name: "Publication 30 jours", module: "PUBLICATION", country: "ML", currency: "XOF", pricingMode: "FIXED", amount: 1500, durationDays: 30 });

    await econ("/global", { enabled: true, confirm: true });
    for (const m of ["PUBLICATION", "SUBSCRIPTIONS"]) { await openModule(m); await econ(`/modules/${m}/categories/ADVERTISER`, { enabled: true, confirm: true }); }
    await ok(submit(), 201);

    // 1. Crédit acheté en formule de publication : il n'expire pas avec un abonnement.
    await product({ code: "PUB1", name: "Publication", module: "PUBLICATION", country: "ML", currency: "XOF", pricingMode: "FIXED", amount: 1000, durationDays: 30 });
    const pub = await ok(call(seller.cookie, "/orders", "POST", { productCode: "PUB1", termsVersion: 0 }), 201);
    await payAndConfirm(seller, pub.id, 1000, "p1");

    // 2. Abonnement avec 2 annonces incluses : disponibles pendant sa durée seulement.
    await product({ code: "ABO2", name: "Abo", module: "SUBSCRIPTIONS", country: "ML", currency: "XOF", pricingMode: "PER_PERIOD", amount: 5000, durationDays: 30, quantity: 2 });
    const abo = await ok(call(seller.cookie, "/orders", "POST", { productCode: "ABO2", termsVersion: 0 }), 201);
    await payAndConfirm(seller, abo.id, 5000, "a1");
    assert.equal((await services.publicationCredits.balance(seller.id)).free, 3);
    await db.query("update ika_commercial_orders set expires_at = now() - interval '1 day' where id = $1", [abo.id]);
    await db.query("update ika_profiles set premium_until = now() - interval '1 day' where user_id = $1", [seller.id]);
    await services.orders.expireDue();
    assert.equal((await services.publicationCredits.balance(seller.id)).free, 1, "seul le crédit de publication reste");
    await ok(submit(), 201);
    assert.equal((await submit()).status, 403, "les crédits de l'abonnement terminé ne sont plus consommables");

    // 3. Trop d'annonces ou de jours : refus avant tout paiement, aucune commande créée.
    await product({ code: "GROS", name: "Gros", module: "PUBLICATION", country: "ML", currency: "XOF", pricingMode: "FIXED", amount: 1000, durationDays: 30, quantity: 600 });
    await product({ code: "ABOLONG", name: "Long", module: "SUBSCRIPTIONS", country: "ML", currency: "XOF", pricingMode: "PER_PERIOD", amount: 1000, durationDays: 2000, quantity: 1 });
    const before = (await db.query("select count(*)::int as n from ika_commercial_orders"))[0].n;
    for (const productCode of ["GROS", "ABOLONG"]) assert.equal((await call(seller.cookie, "/orders", "POST", { productCode, quantity: 2, termsVersion: 0 })).status, 400, productCode);
    assert.equal((await db.query("select count(*)::int as n from ika_commercial_orders"))[0].n, before);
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
