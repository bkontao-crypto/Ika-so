// Un abonnement Premium actif ouvre la publication payante (décision du propriétaire du 29/11/2026), sur PostgreSQL + Express réels :
// module PUBLICATION fermé, abonné avec annonces incluses → l'annonce au-delà du quota passe ; non-abonné → refus ;
// abonnement expiré → refus (crédits intacts) ; coupure générale de la monétisation → refus même pour l'abonné.
import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { sign } from "../server/payments/providers.js";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test d'intégration PostgreSQL ignoré.";
const SECRET = "essai-abonnement-publication";

test("Abonnement actif et publication payante : module fermé, non-abonné, abonnement expiré, coupure générale", { skip }, async () => {
  assert.match(new URL(url).pathname, /test/i);
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const { createApp } = await import("../server/app.js");
  const { getConfig } = await import("../server/config.js");
  const { createServices } = await import("../server/services/index.js");
  const name = `ika_test_abonnement_pub_${process.pid}`;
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
    const seller = await register("abonne");
    const other = await register("sansabonnement");
    const econ = (path, body) => ok(call(boss.cookie, `/staff/economy/monetization${path}`, "PUT", body));
    const product = async (body) => { await ok(call(boss.cookie, "/staff/economy/products", "PUT", body)); await ok(call(boss.cookie, `/staff/economy/products/${body.code}/active`, "PUT", { active: true, confirm: true })); };
    const openModule = async (m) => { await econ(`/modules/${m}`, { enabled: true, confirm: true }); await econ(`/modules/${m}/categories/STANDARD`, { enabled: true, confirm: true }); await econ(`/modules/${m}/countries/ML`, { enabled: true, confirm: true }); };
    const payAndConfirm = async (who, orderId, amount, eventId) => {
      const pay = await ok(call(who.cookie, `/orders/${orderId}/pay`, "POST", {}));
      const [p] = await db.query("select provider_ref from ika_payments where id = $1", [pay.payment.id]);
      const raw = JSON.stringify({ eventId, providerRef: p.provider_ref, status: "PAID", amountXof: amount });
      const r = await fetch(`${base}/payments/webhook`, { method: "POST", headers: { "content-type": "application/json", "x-ika-signature": sign(SECRET, raw) }, body: raw });
      assert.equal(r.status, 200);
      return pay.payment.id;
    };
    let n = 0;
    const submitAs = (who) => { n += 1; return call(who.cookie, "/listings", "POST", {
      title: `Maison essai abonnement ${n}`, description: `Description complète de l'annonce d'essai numéro ${n}, assez longue.`, category: "Terrain",
      transactionType: "Vente", roadAccess: "Goudronné", declaredDocument: "Titre Foncier", price: 1000000 * n, neighborhood: "ACI 2000", surfaceLabel: `${100 + n} m²`, surfaceM2: 100 + n, imageUrls: ["/media/essai.jpg"], fullName: "Essai annonceur", countryCode: "ML" }); };
    const bal = () => services.publicationCredits.balance(seller.id);
    await db.query("update ika_profiles set phone = '+22376000001', phone_verified_at = now() where user_id = $1", [seller.id]);
    await db.query("update ika_profiles set phone = '+22376000002', phone_verified_at = now() where user_id = $1", [other.id]);
    await ok(call(boss.cookie, "/staff/superadmin-settings/payments_policy", "PUT", { value: { onlineEnabled: true } }));
    await db.query("insert into ika_superadmin_settings (key, value) values ('account_rules', $1::jsonb) on conflict (key) do update set value = excluded.value", [JSON.stringify({ listingCapIndividual: 1, listingCapAgency: 1, advertiserApplicationRequired: false })]);
    await product({ code: "ABO_PRO", name: "Abonnement pro", module: "SUBSCRIPTIONS", country: "ML", currency: "XOF", pricingMode: "PER_PERIOD", amount: 5000, durationDays: 30, quantity: 3 });
    await econ("/global", { enabled: true, confirm: true });
    await openModule("SUBSCRIPTIONS"); // le module PUBLICATION reste FERMÉ pendant tout le test
    await ok(call(boss.cookie, "/staff/superadmin-settings/payments_policy", "PUT", { value: { onlineEnabled: true } }));

    // 1. Abonnement avec 3 annonces incluses acheté et payé : Premium actif, 3 crédits libres.
    const order = await ok(call(seller.cookie, "/orders", "POST", { productCode: "ABO_PRO", termsVersion: 0 }), 201);
    await payAndConfirm(seller, order.id, 5000, "ab1");
    assert.deepEqual(await bal(), { free: 3, used: 0 });
    assert.equal(await services.publicationCredits.open(seller.id), true, "abonné actif : la publication est ouverte malgré le module fermé");
    assert.equal(await services.publicationCredits.open(other.id), false, "sans abonnement : module fermé = fermé");

    // 2. Première annonce : dans le quota gratuit, aucun crédit consommé.
    await ok(submitAs(seller), 201);
    assert.deepEqual(await bal(), { free: 3, used: 0 });

    // 3. Au-delà du quota, module PUBLICATION fermé : l'abonné passe et consomme un crédit.
    const paid = await ok(submitAs(seller), 201);
    assert.deepEqual(await bal(), { free: 2, used: 1 });
    assert.equal((await db.query("select listing_id from ika_publication_credits where user_id = $1 and used_at is not null", [seller.id]))[0].listing_id, paid.id);
    assert.equal((await db.query("select status from ika_listings where id = $1", [paid.id]))[0].status, "PENDING", "la modération décide toujours");

    // 4. Compte sans abonnement ni crédit : une annonce gratuite, puis refus au-delà du quota.
    await ok(submitAs(other), 201);
    assert.equal((await submitAs(other)).status, 403);
    assert.deepEqual(await services.publicationCredits.balance(other.id), { free: 0, used: 0 });

    // 5. Abonnement expiré (crédits libres encore présents) : refus, crédits intacts.
    await db.query("update ika_profiles set premium_until = now() - interval '1 day' where user_id = $1", [seller.id]);
    assert.equal(await services.publicationCredits.open(seller.id), false);
    assert.equal((await submitAs(seller)).status, 403);
    assert.deepEqual(await bal(), { free: 2, used: 1 });

    // 6. Abonnement de nouveau actif : l'annonce passe.
    await db.query("update ika_profiles set premium_until = now() + interval '10 days' where user_id = $1", [seller.id]);
    await ok(submitAs(seller), 201);
    assert.deepEqual(await bal(), { free: 1, used: 2 });

    // 7. Coupure générale de la monétisation : prioritaire, même pour l'abonné avec un crédit libre.
    await econ("/global", { enabled: false });
    assert.equal(await services.publicationCredits.open(seller.id), false);
    const cut = await submitAs(seller);
    assert.equal(cut.status, 403);
    assert.match(cut.body.error, /Plafond atteint/);
    assert.deepEqual(await bal(), { free: 1, used: 2 });

    // 8. Réactivation : le dernier crédit se consomme.
    await econ("/global", { enabled: true, confirm: true });
    await ok(submitAs(seller), 201);
    assert.deepEqual(await bal(), { free: 0, used: 3 });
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
