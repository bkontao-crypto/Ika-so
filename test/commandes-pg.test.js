// Commandes du catalogue sur PostgreSQL + Express réels (cahier d'ordonnance du 28/11/2026, §17, §18, §29.2).
// Module « VERIFICATION » : aucun service branché, la commande payée reste « Paiement confirmé » (la publication a son activateur depuis la 3B).
// Fournisseur de démonstration (« fake ») : aucun argent réel ; ce test prouve la mécanique, pas un opérateur.
import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { sign } from "../server/payments/providers.js";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test d'intégration PostgreSQL ignoré.";
const SECRET = "essai-commandes";

test("Commandes : prix figé côté serveur, paiement, notifications du fournisseur, échec, remboursement, devises, droits", { skip }, async () => {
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
    const config = getConfig({ NODE_ENV: "test", DATABASE_URL: target.href, BOOTSTRAP_ADMIN: "true", PAYMENT_PROVIDER: "fake", PAYMENT_WEBHOOK_SECRET: SECRET });
    const app = createApp({ services: createServices({ db, config, sendSms: async () => ({}) }), config, health: () => db.query("select 1") });
    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    const base = `http://127.0.0.1:${server.address().port}/api`;
    const call = async (cookie, path, method = "GET", body) => {
      const r = await fetch(base + path, { method, headers: { cookie, ...(body ? { "content-type": "application/json" } : {}) }, body: body && JSON.stringify(body) });
      const type = r.headers.get("content-type") ?? "";
      return { status: r.status, body: type.includes("json") ? await r.json() : await r.text(), cookie: r.headers.get("set-cookie")?.split(";")[0] };
    };
    const hook = async (payload, signature) => {
      const raw = JSON.stringify(payload);
      const r = await fetch(`${base}/payments/webhook`, { method: "POST", headers: { "content-type": "application/json", "x-ika-signature": signature ?? sign(SECRET, raw) }, body: raw });
      return { status: r.status, body: await r.json().catch(() => null) };
    };
    const register = async (who) => {
      const r = await call("", "/auth/register", "POST", { name: `Essai ${who}`, email: `${who}@test.local`, password: "MotDePasse-Test-1", acceptTerms: true, dataConsent: "essential" });
      assert.equal(r.status, 201, JSON.stringify(r.body));
      const [row] = await db.query("select id from ika_users where email = $1", [`${who}@test.local`]);
      return { cookie: r.cookie, id: row.id };
    };
    const boss = await register("patron");
    const buyer = await register("acheteur");
    const other = await register("autre");
    const adminUser = await register("admin");
    await db.query("update ika_profiles set staff_role = 'ADMIN' where user_id = $1", [adminUser.id]);
    const ok = async (pending, status = 200) => { const r = await pending; assert.equal(r.status, status, JSON.stringify(r.body)); return r.body; };
    const econ = (path, body) => ok(call(boss.cookie, `/staff/economy/monetization${path}`, "PUT", body));
    const product = (body) => ok(call(boss.cookie, "/staff/economy/products", "PUT", body));
    const activate = (code) => ok(call(boss.cookie, `/staff/economy/products/${code}/active`, "PUT", { active: true, confirm: true }));
    const order = (who, body) => call(who.cookie, "/orders", "POST", { country: "ML", ...body });

    await product({ code: "PUB_PRO", name: "Publication professionnelle", module: "VERIFICATION", country: "ML", currency: "XOF", pricingMode: "FIXED", amount: 2500, durationDays: 30, conditions: "Conditions v1" });
    await activate("PUB_PRO");

    // 1. Monétisation fermée : aucune commande, même par appel direct.
    assert.equal((await order(buyer, { productCode: "PUB_PRO", termsVersion: 1 })).status, 403);
    assert.equal((await db.query("select 1 from ika_commercial_orders")).length, 0);

    await econ("/global", { enabled: true, confirm: true });
    await econ("/modules/VERIFICATION", { enabled: true, confirm: true });
    await econ("/modules/VERIFICATION/categories/STANDARD", { enabled: true, confirm: true });
    await econ("/modules/VERIFICATION/countries/ML", { enabled: true, confirm: true });
    assert.deepEqual(await ok(call(buyer.cookie, "/orders/catalog/VERIFICATION?country=ML")), [],
      "le catalogue ne doit pas afficher des offres tant que le paiement en ligne est fermé");
    assert.equal((await order(buyer, { productCode: "PUB_PRO", termsVersion: 1 })).status, 403,
      "un appel direct ne doit pas créer une commande impossible à payer");
    assert.equal((await db.query("select 1 from ika_commercial_orders")).length, 0);
    assert.equal((await call(boss.cookie, "/staff/superadmin-settings/payments_policy", "PUT", { value: { onlineEnabled: true } })).status, 200);

    // 2. Conditions obligatoires ; prix envoyé par le client ignoré ; photographie du prix.
    assert.equal((await order(buyer, { productCode: "PUB_PRO" })).status, 403);
    const o1 = await ok(order(buyer, { productCode: "PUB_PRO", termsVersion: 1, amount: 1, total: 1, currency: "EUR" }), 201);
    assert.equal(o1.status, "PENDING");
    assert.equal(o1.total, 2500);
    assert.equal(o1.currency, "XOF");
    assert.match(o1.reference, /^CMD-\d{4}-\d{6}$/);
    const again = await ok(order(buyer, { productCode: "PUB_PRO", termsVersion: 1 }), 201);
    assert.equal(again.id, o1.id, "double envoi : la commande en attente est reprise");
    // Hausse de prix après la commande : la commande garde son prix.
    await product({ code: "PUB_PRO", name: "Publication professionnelle", module: "VERIFICATION", country: "ML", currency: "XOF", pricingMode: "FIXED", amount: 3000, durationDays: 30, conditions: "Conditions v1" });
    const [snap] = await db.query("select unit_amount, conditions, terms_version from ika_order_items where order_id = $1", [o1.id]);
    assert.equal(Number(snap.unit_amount), 2500);
    assert.equal(snap.terms_version, 1);
    assert.equal(snap.conditions, "Conditions v1");

    // 3. Droits : un autre compte ne voit ni ne paie la commande.
    assert.equal((await call(other.cookie, `/orders/${o1.id}/pay`, "POST", {})).status, 404);
    assert.equal((await call(adminUser.cookie, "/staff/economy/orders")).status, 403);
    assert.deepEqual(await ok(call(other.cookie, "/me/orders")), []);

    // 4. Paiement : montant de la commande, une seule demande en attente.
    const pay1 = await ok(call(buyer.cookie, `/orders/${o1.id}/pay`, "POST", { amount: 1 }));
    assert.equal(pay1.payment.amountXof, 2500);
    assert.equal(pay1.payment.kind, "ORDER");
    assert.equal(pay1.payment.currency, "XOF");
    const pay1b = await ok(call(buyer.cookie, `/orders/${o1.id}/pay`, "POST", {}));
    assert.equal(pay1b.payment.id, pay1.payment.id);
    const [p1] = await db.query("select provider_ref from ika_payments where id = $1", [pay1.payment.id]);
    const status = async (id) => (await db.query("select status from ika_commercial_orders where id = $1", [id]))[0].status;
    assert.equal(await status(o1.id), "PAYMENT_INITIATED");

    // 5. Notifications du fournisseur : signature fausse, référence inconnue, puis confirmation, répétée.
    assert.equal((await hook({ eventId: "e0", providerRef: p1.provider_ref, status: "PAID", amountXof: 2500 }, "faux")).status, 403);
    assert.equal((await hook({ eventId: "e-inconnu", providerRef: "fake_inexistant", status: "PAID", amountXof: 2500 })).status, 404);
    assert.equal(await status(o1.id), "PAYMENT_INITIATED", "aucune activation sans confirmation valide");
    assert.equal((await hook({ eventId: "e1", providerRef: p1.provider_ref, status: "PAID", amountXof: 2500 })).status, 200);
    assert.equal(await status(o1.id), "PAID");
    assert.equal((await hook({ eventId: "e1", providerRef: p1.provider_ref, status: "PAID", amountXof: 2500 })).body.duplicate, true);
    assert.equal((await hook({ eventId: "e1-bis", providerRef: p1.provider_ref, status: "PAID", amountXof: 2500 })).body.alreadyPaid, true);
    const inv = await db.query("select label, amount_xof, currency, order_id from ika_invoices where order_id = $1", [o1.id]);
    assert.equal(inv.length, 1, "une seule facture");
    assert.equal(inv[0].amount_xof, 2500);
    assert.equal(inv[0].currency, "XOF");
    assert.match(inv[0].label, /CMD-.*Publication professionnelle/);
    const notes = await db.query("select title from ika_notifications where user_id = $1 and kind = 'ORDER'", [buyer.id]);
    assert.equal(notes.length, 1);
    const events = await db.query("select from_status, to_status from ika_order_events where order_id = $1 order by created_at, id", [o1.id]);
    assert.deepEqual(events.map((e) => e.to_status), ["PENDING", "PAYMENT_INITIATED", "PAID"]);
    assert.equal((await call(buyer.cookie, `/orders/${o1.id}/pay`, "POST", {})).status, 409, "commande payée : pas de second paiement");
    assert.equal((await call(buyer.cookie, `/orders/${o1.id}/cancel`, "POST", {})).status, 409);

    // 6. Montant incorrect : paiement en anomalie, commande non payée.
    const o2 = await ok(order(buyer, { productCode: "PUB_PRO", termsVersion: 1, quantity: 2 }), 201);
    assert.equal(o2.total, 6000, "nouveau prix pour une nouvelle commande, quantité comprise");
    const pay2 = await ok(call(buyer.cookie, `/orders/${o2.id}/pay`, "POST", {}));
    const [p2] = await db.query("select provider_ref from ika_payments where id = $1", [pay2.payment.id]);
    assert.equal((await hook({ eventId: "e2", providerRef: p2.provider_ref, status: "PAID", amountXof: 100 })).body.mismatch, true);
    assert.equal(await status(o2.id), "PAYMENT_INITIATED");
    assert.equal((await db.query("select status from ika_payments where id = $1", [pay2.payment.id]))[0].status, "MISMATCH");

    // 7. Paiement refusé : commande en échec, nouvel essai possible, puis annulation.
    const o3 = await ok(order(buyer, { productCode: "PUB_PRO", termsVersion: 1, quantity: 3 }), 201);
    const pay3 = await ok(call(buyer.cookie, `/orders/${o3.id}/pay`, "POST", {}));
    const [p3] = await db.query("select provider_ref from ika_payments where id = $1", [pay3.payment.id]);
    await hook({ eventId: "e3", providerRef: p3.provider_ref, status: "FAILED", amountXof: 9000 });
    assert.equal(await status(o3.id), "FAILED");
    assert.equal((await db.query("select count(*)::int as n from ika_notifications where user_id = $1 and kind = 'ORDER_PAYMENT_FAILED'", [buyer.id]))[0].n, 1,
      "un échec fournisseur doit notifier le client après le changement d'état");
    const retry = await ok(call(buyer.cookie, `/orders/${o3.id}/pay`, "POST", {}));
    assert.notEqual(retry.payment.id, pay3.payment.id);
    assert.equal(await status(o3.id), "PAYMENT_INITIATED");
    assert.equal((await call(buyer.cookie, `/orders/${o3.id}/cancel`, "POST", {})).status, 409, "paiement en cours : pas d'annulation");

    // 8. Remboursement : demande, refus, puis remboursement noté par l'équipe → commande remboursée.
    assert.equal((await call(buyer.cookie, `/orders/${o1.id}/refund-request`, "POST", { reason: "x" })).status, 400);
    assert.equal((await ok(call(buyer.cookie, `/orders/${o1.id}/refund-request`, "POST", { reason: "Annonce déjà vendue" }))).status, "REFUND_REQUESTED");
    assert.equal((await db.query("select count(*)::int as n from ika_notifications where user_id = $1 and kind = 'ORDER_REFUND_REQUESTED'", [buyer.id]))[0].n, 1);
    assert.ok((await db.query("select count(*)::int as n from ika_notifications where user_id = $1 and kind = 'ORDER_REFUND_REVIEW'", [boss.id]))[0].n >= 1,
      "le Superadmin chargé des décisions de remboursement doit être alerté");
    assert.equal((await db.query("select count(*)::int as n from ika_notifications where user_id = $1 and kind = 'ORDER_REFUND_REVIEW'", [adminUser.id]))[0].n, 0,
      "un ADMIN sans droit de décision financière ne doit pas recevoir cette alerte");
    assert.equal((await ok(call(boss.cookie, `/staff/economy/orders/${o1.id}/reject-refund`, "POST", { note: "Service consommé" }))).status, "PAID");
    assert.equal((await db.query("select count(*)::int as n from ika_notifications where user_id = $1 and kind = 'ORDER_REFUND_REJECTED'", [buyer.id]))[0].n, 1);
    await ok(call(buyer.cookie, `/orders/${o1.id}/refund-request`, "POST", { reason: "Nouvelle demande motivée" }));
    await ok(call(boss.cookie, `/staff/payments/${pay1.payment.id}/refund`, "POST", { reason: "Geste commercial" }));
    assert.equal((await db.query("select count(*)::int as n from ika_notifications where user_id = $1 and kind = 'ORDER_REFUNDED'", [buyer.id]))[0].n, 1);
    assert.equal(await status(o1.id), "REFUNDED");
    assert.equal((await db.query("select status from ika_payments where id = $1", [pay1.payment.id]))[0].status, "REFUNDED");
    assert.equal((await ok(call(boss.cookie, `/staff/payments/${pay1.payment.id}/refund`, "POST", { reason: "Encore" }))).alreadyRefunded, true);
    const detail = await ok(call(boss.cookie, `/staff/economy/orders/${o1.id}`));
    assert.deepEqual(detail.history.map((h) => h.to), ["PENDING", "PAYMENT_INITIATED", "PAID", "REFUND_REQUESTED", "PAID", "REFUND_REQUESTED", "REFUNDED"]);
    assert.equal(detail.snapshots[0].amount, 2500);

    // 9. Autre devise : les offres GNF ne sont pas proposées au paiement tant que le fournisseur accepte uniquement XOF.
    await db.query("insert into ika_countries (code, name, currency, timezone, active) values ('GN', 'Guinée', 'GNF', 'Africa/Conakry', true) on conflict do nothing");
    await econ("/modules/VERIFICATION/countries/GN", { enabled: true, confirm: true });
    await product({ code: "PUB_PRO_GN", name: "Publication pro Guinée", module: "VERIFICATION", country: "GN", currency: "GNF", pricingMode: "FIXED", amount: 25000 });
    await activate("PUB_PRO_GN");
    const gnOffers = await ok(call(buyer.cookie, "/orders/catalog/VERIFICATION?country=GN"));
    assert.ok(!gnOffers.some((item) => item.code === "PUB_PRO_GN"), "une offre dans une devise non prise en charge ne doit pas être affichée");
    assert.equal((await order(buyer, { productCode: "PUB_PRO_GN", country: "GN" })).status, 400,
      "une commande GNF ne doit pas être créée si aucun encaissement GNF n'est disponible");
    assert.equal((await order(buyer, { productCode: "PUB_PRO_GN", country: "ML" })).status, 403, "pays de la commande = pays du produit");

    // 9 bis. Plafond fournisseur : une commande supérieure à 5 000 000 FCFA n'est ni proposée ni créée.
    await product({ code: "PUB_PRO_BIG", name: "Publication montant élevé", module: "VERIFICATION", country: "ML", currency: "XOF", pricingMode: "FIXED", amount: 5000001 });
    await activate("PUB_PRO_BIG");
    const mlOffers = await ok(call(buyer.cookie, "/orders/catalog/VERIFICATION?country=ML"));
    assert.ok(!mlOffers.some((item) => item.code === "PUB_PRO_BIG"), "une offre au-dessus du plafond fournisseur ne doit pas être affichée");
    assert.equal((await order(buyer, { productCode: "PUB_PRO_BIG", country: "ML" })).status, 400);

    const totals = (await ok(call(boss.cookie, "/staff/economy/orders"))).totals;
    assert.ok(totals.every((t) => t.currency === "XOF"), "aucune commande non encaissable ne doit être créée");

    // 10. Produit gratuit : reste achetable sans fournisseur et sans demande de paiement.
    await product({ code: "PUB_GRATUITE", name: "Publication gratuite", module: "VERIFICATION", country: "ML", currency: "XOF", pricingMode: "FIXED", amount: 0 });
    await activate("PUB_GRATUITE");
    const free = await ok(order(buyer, { productCode: "PUB_GRATUITE" }), 201);
    assert.equal(free.status, "PAID");
    assert.equal((await db.query("select 1 from ika_payments where order_id = $1", [free.id])).length, 0);

    // 10 bis. Remboursement confirmé par le FOURNISSEUR (webhook) : « provider » n'est pas un compte, la commande doit quand même suivre.
    const o5 = await ok(order(buyer, { productCode: "PUB_PRO", termsVersion: 1, quantity: 5 }), 201);
    const pay5 = await ok(call(buyer.cookie, `/orders/${o5.id}/pay`, "POST", {}));
    const [p5] = await db.query("select provider_ref from ika_payments where id = $1", [pay5.payment.id]);
    await hook({ eventId: "e5", providerRef: p5.provider_ref, status: "PAID", amountXof: o5.total });
    const back = await hook({ eventId: "e5-r", providerRef: p5.provider_ref, status: "REFUNDED", amountXof: o5.total, refundRef: "R-5" });
    assert.equal(back.status, 200, JSON.stringify(back.body));
    assert.equal(await status(o5.id), "REFUNDED");
    const [lastEvent] = await db.query("select actor_id, note from ika_order_events where order_id = $1 and to_status = 'REFUNDED'", [o5.id]);
    assert.equal(lastEvent.actor_id, null);
    assert.match(lastEvent.note, /^Fournisseur : /);

    // 11. Coupure : la configuration est relue au paiement.
    const o4 = await ok(order(buyer, { productCode: "PUB_PRO", termsVersion: 1, quantity: 4 }), 201);
    await econ("/modules/VERIFICATION", { enabled: false });
    assert.equal((await call(buyer.cookie, `/orders/${o4.id}/pay`, "POST", {})).status, 403);
    assert.equal((await db.query("select 1 from ika_payments where order_id = $1", [o4.id])).length, 0);

    // 12. Intégrité : un paiement de commande sans commande est impossible ; une commande payée ne peut pas être supprimée.
    await assert.rejects(db.query("insert into ika_payments (id, user_id, days, amount_xof, provider, kind) values ('pay_x', $1, 0, 100, 'fake', 'ORDER')", [buyer.id]));
    await assert.rejects(db.query("delete from ika_commercial_orders where id = $1", [o1.id]));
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
