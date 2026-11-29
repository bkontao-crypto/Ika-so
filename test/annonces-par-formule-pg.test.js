// Nombre d'annonces par formule (Phase 3B, suite) sur PostgreSQL + Express réels : le produit porte le nombre, la commande le fige,
// le paiement confirmé crée les crédits (publication : par achat ; abonnement : en plus du quota gratuit), le remboursement retire les crédits libres.
import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { sign } from "../server/payments/providers.js";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test d'intégration PostgreSQL ignoré.";
const SECRET = "essai-formules";

test("Annonces par formule : nombre figé dans la commande, crédits de publication et d'abonnement, remboursement, abonné avec module fermé", { skip }, async () => {
  assert.match(new URL(url).pathname, /test/i);
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const { createApp } = await import("../server/app.js");
  const { getConfig } = await import("../server/config.js");
  const { createServices } = await import("../server/services/index.js");
  const name = `ika_test_formules_${process.pid}`;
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
    const submit = (who = seller) => { n += 1; return call(who.cookie, "/listings", "POST", {
      title: `Maison essai publication ${n}`, description: `Description complète de l'annonce d'essai numéro ${n}, assez longue.`, category: "Terrain",
      transactionType: "Vente", roadAccess: "Goudronné", declaredDocument: "Titre Foncier", price: 1000000 * n, neighborhood: "ACI 2000", surfaceLabel: `${100 + n} m²`, surfaceM2: 100 + n, imageUrls: ["/media/essai.jpg"], fullName: "Essai vendeur", countryCode: "ML" }); };
    await db.query("update ika_profiles set phone = '+22376000001', phone_verified_at = now() where user_id = $1", [seller.id]);
    await ok(call(boss.cookie, "/staff/superadmin-settings/payments_policy", "PUT", { value: { onlineEnabled: true } }));
    await db.query("insert into ika_superadmin_settings (key, value) values ('account_rules', $1::jsonb) on conflict (key) do update set value = excluded.value", [JSON.stringify({ listingCapIndividual: 1, listingCapAgency: 1, advertiserApplicationRequired: false })]);
    await product({ code: "PUB_30J", name: "Publication 30 jours", module: "PUBLICATION", country: "ML", currency: "XOF", pricingMode: "FIXED", amount: 1500, durationDays: 30 });

    const bal = () => services.publicationCredits.balance(seller.id);
    const itemOf = async (orderId) => (await db.query("select listings_included, quantity from ika_order_items where order_id = $1", [orderId]))[0];
    await product({ code: "PUB_PACK", name: "Pack 5 annonces", module: "PUBLICATION", country: "ML", currency: "XOF", pricingMode: "FIXED", amount: 4000, durationDays: 30, quantity: 5 });
    await product({ code: "PUB_UNE", name: "Une annonce", module: "PUBLICATION", country: "ML", currency: "XOF", pricingMode: "FIXED", amount: 1000, durationDays: 30 });
    await product({ code: "ABO_PRO", name: "Abonnement pro", module: "SUBSCRIPTIONS", country: "ML", currency: "XOF", pricingMode: "PER_PERIOD", amount: 5000, durationDays: 30, quantity: 3 });
    await product({ code: "ABO_SIMPLE", name: "Abonnement simple", module: "SUBSCRIPTIONS", country: "ML", currency: "XOF", pricingMode: "PER_PERIOD", amount: 2000, durationDays: 30 });
    await econ("/global", { enabled: true, confirm: true });
    await openModule("PUBLICATION");
    await openModule("SUBSCRIPTIONS");
    await ok(call(boss.cookie, "/staff/superadmin-settings/payments_policy", "PUT", { value: { onlineEnabled: true } }));

    // 1. Validation du nombre : entier de 1 à 1000, sinon refus ; le catalogue public l'expose.
    for (const quantity of [0, -3, 1001, 2.5]) assert.equal((await call(boss.cookie, "/staff/economy/products", "PUT", { code: "PUB_MAUVAIS", name: "Mauvais", module: "PUBLICATION", country: "ML", currency: "XOF", pricingMode: "FIXED", amount: 1000, durationDays: 30, quantity })).status, 400, `quantité ${quantity}`);
    const catalog = await ok(call(seller.cookie, "/orders/catalog/PUBLICATION?country=ML"));
    assert.equal(catalog.find((p) => p.code === "PUB_PACK").quantity, 5);

    // 2. Pack de 5 : rien avant le paiement ; le paiement confirmé crée 5 crédits libres de 30 jours ; la ligne fige le nombre.
    const o1 = await ok(call(seller.cookie, "/orders", "POST", { productCode: "PUB_PACK", termsVersion: 0 }), 201);
    assert.deepEqual(await bal(), { free: 0, used: 0 });
    assert.equal((await itemOf(o1.id)).listings_included, 5);
    await payAndConfirm(seller, o1.id, 4000, "f1");
    assert.deepEqual(await bal(), { free: 5, used: 0 });
    assert.deepEqual((await db.query("select distinct duration_days from ika_publication_credits where user_id = $1", [seller.id])).map((r) => r.duration_days), [30]);

    // 3. Le propriétaire change le nombre : la commande déjà payée ne bouge pas ; la suivante prend le nouveau nombre, multiplié par les achats.
    await product({ code: "PUB_PACK", name: "Pack 2 annonces", module: "PUBLICATION", country: "ML", currency: "XOF", pricingMode: "FIXED", amount: 4000, durationDays: 30, quantity: 2 });
    assert.equal((await itemOf(o1.id)).listings_included, 5);
    assert.deepEqual(await bal(), { free: 5, used: 0 });
    const o2 = await ok(call(seller.cookie, "/orders", "POST", { productCode: "PUB_PACK", quantity: 2, termsVersion: 0 }), 201);
    assert.equal((await itemOf(o2.id)).listings_included, 2);
    const pay2 = await payAndConfirm(seller, o2.id, 8000, "f2");
    assert.deepEqual(await bal(), { free: 9, used: 0 }, "2 achats × 2 annonces = 4 crédits de plus");

    // 4. Produit sans nombre : comportement d'avant, une annonce par achat.
    const o3 = await ok(call(seller.cookie, "/orders", "POST", { productCode: "PUB_UNE", termsVersion: 0 }), 201);
    assert.equal((await itemOf(o3.id)).listings_included, null);
    await payAndConfirm(seller, o3.id, 1000, "f3");
    assert.deepEqual(await bal(), { free: 10, used: 0 });

    // 5. Remboursement : seuls les crédits libres de CETTE commande sont retirés.
    await ok(call(boss.cookie, `/staff/payments/${pay2}/refund`, "POST", { reason: "Geste commercial" }));
    assert.deepEqual(await bal(), { free: 6, used: 0 });
    assert.equal((await orderRow(o2.id)).status, "REFUNDED");

    // 6. Abonnement avec annonces incluses : Premium activé ET 3 crédits valables toute la durée achetée.
    const o4 = await ok(call(seller.cookie, "/orders", "POST", { productCode: "ABO_PRO", termsVersion: 0 }), 201);
    assert.equal((await itemOf(o4.id)).listings_included, 3);
    const pay4 = await payAndConfirm(seller, o4.id, 5000, "f4");
    assert.equal(daysLeft((await db.query("select premium_until from ika_profiles where user_id = $1", [seller.id]))[0].premium_until), 30);
    assert.deepEqual(await bal(), { free: 9, used: 0 });
    assert.deepEqual((await db.query("select duration_days from ika_publication_credits where order_id = $1", [o4.id])).map((r) => r.duration_days), [30, 30, 30]);

    // 7. Deux mois achetés : les 3 annonces courent 60 jours.
    const o5 = await ok(call(seller.cookie, "/orders", "POST", { productCode: "ABO_PRO", quantity: 2, termsVersion: 0 }), 201);
    await payAndConfirm(seller, o5.id, 10000, "f5");
    assert.deepEqual((await db.query("select distinct duration_days from ika_publication_credits where order_id = $1", [o5.id])).map((r) => r.duration_days), [60]);
    assert.deepEqual(await bal(), { free: 12, used: 0 });

    // 8. Abonnement sans nombre : Premium seul, aucune annonce en plus.
    const o6 = await ok(call(seller.cookie, "/orders", "POST", { productCode: "ABO_SIMPLE", termsVersion: 0 }), 201);
    assert.equal((await itemOf(o6.id)).listings_included, null);
    await payAndConfirm(seller, o6.id, 2000, "f6");
    assert.deepEqual(await bal(), { free: 12, used: 0 });

    // 9. Remboursement d'un abonnement : Premium et crédits libres retirés.
    await ok(call(boss.cookie, `/staff/payments/${pay4}/refund`, "POST", { reason: "Geste commercial" }));
    assert.deepEqual(await bal(), { free: 9, used: 0 });
    assert.equal((await db.query("select 1 from ika_publication_credits where order_id = $1", [o4.id])).length, 0);

    // 10. Décision du 29/11 : module PUBLICATION fermé, l'abonné Premium (crédits libres) publie au-delà du quota gratuit ;
    //     un non-abonné avec un crédit est refusé (plafond) ; la coupure générale l'emporte, même pour l'abonné.
    assert.ok(new Date((await db.query("select premium_until from ika_profiles where user_id = $1", [seller.id]))[0].premium_until) > new Date(), "abonnement encore actif (achats 7 et 8)");
    await econ("/modules/PUBLICATION", { enabled: false });
    await ok(submit(), 201); // dans le quota gratuit (1)
    await ok(submit(), 201); // au-delà : un crédit libre est consommé grâce à l'abonnement
    assert.deepEqual(await bal(), { free: 8, used: 1 });
    await db.query("update ika_profiles set phone = '+22376000002', phone_verified_at = now() where user_id = $1", [other.id]);
    await db.query("insert into ika_publication_credits (id, user_id, duration_days) values ('pc_autre', $1, 30)", [other.id]);
    await ok(submit(other), 201);
    const denied = await submit(other);
    assert.equal(denied.status, 403, JSON.stringify(denied.body));
    assert.match(denied.body.error ?? denied.body.message ?? JSON.stringify(denied.body), /Plafond atteint/);
    assert.doesNotMatch(JSON.stringify(denied.body), /Formules/, "non-abonné : publication payante fermée, pas une simple absence de crédit");
    assert.equal((await db.query("select used_at from ika_publication_credits where id = 'pc_autre'"))[0].used_at, null, "crédit du non-abonné intact");
    await econ("/global", { enabled: false });
    const cut = await submit();
    assert.equal(cut.status, 403, JSON.stringify(cut.body));
    assert.doesNotMatch(JSON.stringify(cut.body), /Formules/);
    assert.deepEqual(await bal(), { free: 8, used: 1 }, "coupure générale : aucun crédit consommé");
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
