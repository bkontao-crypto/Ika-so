// Phase 3B (publication payante) sur PostgreSQL + Express réels : quota gratuit intact quand la monétisation est coupée ; au-delà du quota,
// un crédit payé (webhook signé d'essai) est consommé à la création ; la période payée part de la validation par la modération.
import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { sign } from "../server/payments/providers.js";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test d'intégration PostgreSQL ignoré.";
const SECRET = "essai-publication";

test("Publication payante : quota gratuit, crédit payé, période payée, remboursement", { skip }, async () => {
  assert.match(new URL(url).pathname, /test/i);
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const { createApp } = await import("../server/app.js");
  const { getConfig } = await import("../server/config.js");
  const { createServices } = await import("../server/services/index.js");
  const name = `ika_test_publication_${process.pid}`;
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

    // 1. Monétisation coupée : parcours gratuit puis plafond, comme avant (aucune mention des crédits).
    const free = await ok(submit(), 201);
    const closed = await submit();
    assert.equal(closed.status, 403);
    assert.match(closed.body.error, /Plafond atteint/);
    assert.doesNotMatch(closed.body.error, /crédit/);

    // 2. Module ouvert sans crédit : refus qui propose l'achat.
    await econ("/global", { enabled: true, confirm: true });
    await openModule("PUBLICATION");
    // La première annonce a fait du compte un « annonceur » : sa catégorie doit être ouverte elle aussi.
    await econ("/modules/PUBLICATION/categories/ADVERTISER", { enabled: true, confirm: true });
    const noCredit = await submit();
    assert.equal(noCredit.status, 403);
    assert.match(noCredit.body.error, /crédit de publication/);

    // 3. Commande sans cible ; rien avant le paiement ; paiement confirmé = 1 crédit libre.
    assert.equal((await call(seller.cookie, "/orders", "POST", { productCode: "PUB_30J", termsVersion: 0, target: { type: "listing", id: free.id } })).status, 400);
    const order = await ok(call(seller.cookie, "/orders", "POST", { productCode: "PUB_30J", termsVersion: 0 }), 201);
    assert.equal((await credits()).length, 0);
    await payAndConfirm(seller, order.id, 1500, "p1");
    assert.deepEqual(await ok(call(seller.cookie, "/me/publication-credits")), { free: 1, used: 0 });
    assert.equal((await call("", "/me/publication-credits")).status, 401);
    assert.deepEqual(await services.publicationCredits.balance(seller.id), { free: 1, used: 0 });

    // 4. Module coupé : le crédit n'est pas consommé.
    await econ("/modules/PUBLICATION", { enabled: false });
    assert.equal((await submit()).status, 403);
    assert.deepEqual(await services.publicationCredits.balance(seller.id), { free: 1, used: 0 });
    await econ("/modules/PUBLICATION", { enabled: true, confirm: true });

    // 5. L'annonce au-delà du quota consomme le crédit, reste en modération, sans date de fin avant validation.
    const paid = await ok(submit(), 201);
    assert.equal((await row(paid.id)).status, "PENDING");
    assert.equal((await row(paid.id)).expires_at, null);
    assert.equal((await credits())[0].listing_id, paid.id);
    assert.equal((await submit()).status, 403, "un seul crédit : pas d'annonce de plus");

    // 6. Validation : 30 jours comptés depuis la publication, même si le propriétaire demandait plus.
    await db.query("update ika_listings set expires_at = now() + interval '300 days' where id = $1", [paid.id]);
    await approve(paid.id);
    assert.equal((await row(paid.id)).status, "PUBLISHED");
    assert.equal(daysLeft((await row(paid.id)).expires_at), 30);
    const periodEnd = (await credits())[0].period_ends_at;
    assert.equal(daysLeft(periodEnd), 30);

    // 7. Nouvelle validation après modification : la période payée n'est pas relancée.
    await db.query("update ika_listings set status = 'PENDING', expires_at = null where id = $1", [paid.id]);
    await approve(paid.id);
    assert.equal(new Date((await row(paid.id)).expires_at).getTime(), new Date(periodEnd).getTime());
    assert.equal(new Date((await credits())[0].period_ends_at).getTime(), new Date(periodEnd).getTime());

    // 8. L'annonce gratuite garde la règle d'origine (45 jours).
    await approve(free.id);
    assert.equal(daysLeft((await row(free.id)).expires_at), 45);

    // 9. Période payée terminée mais annonce encore en ligne (prolongée) : elle revient dans le quota gratuit.
    assert.equal(await services.publicationCredits.usedActive(db, seller.id), 1);
    await db.query("update ika_publication_credits set period_ends_at = now() - interval '1 day' where listing_id = $1", [paid.id]);
    assert.equal(await services.publicationCredits.usedActive(db, seller.id), 0);

    // 10. Remboursement : les crédits libres sont retirés, les crédits utilisés restent.
    const order2 = await ok(call(seller.cookie, "/orders", "POST", { productCode: "PUB_30J", quantity: 2, termsVersion: 0 }), 201);
    const pay2 = await payAndConfirm(seller, order2.id, 3000, "p2");
    assert.deepEqual(await services.publicationCredits.balance(seller.id), { free: 2, used: 1 });
    await ok(call(boss.cookie, `/staff/payments/${pay2}/refund`, "POST", { reason: "Geste commercial" }));
    assert.deepEqual(await services.publicationCredits.balance(seller.id), { free: 0, used: 1 });
    assert.equal((await orderRow(order2.id)).status, "REFUNDED");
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
