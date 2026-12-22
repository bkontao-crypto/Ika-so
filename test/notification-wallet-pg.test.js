// TASK-025 : test d'intégration PostgreSQL isolé du portefeuille notifications.
// Aucun fournisseur SMS/e-mail/WhatsApp ni paiement réel n'est appelé.
import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test PostgreSQL isolé ignoré.";

test("portefeuille notifications : réservations concurrentes, débit et rapprochement atomiques", { skip }, async () => {
  assert.match(new URL(url).pathname, /test/i);
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const { createApp } = await import("../server/app.js");
  const { getConfig } = await import("../server/config.js");
  const { createServices } = await import("../server/services/index.js");
  const name = `ika_test_notify_${process.pid}`;
  const admin = createDb(url);
  await admin.query(`create database ${name}`);
  const target = new URL(url); target.pathname = `/${name}`;
  const db = createDb(target.href);
  let server;
  try {
    await migrate(db, () => {});
    const config = getConfig({ NODE_ENV: "test", DATABASE_URL: target.href, BOOTSTRAP_ADMIN: "true", PAYMENT_PROVIDER: "fake", PAYMENT_WEBHOOK_SECRET: "notification-wallet-test" });
    const services = createServices({ db, config, sendSms: async () => ({}) });
    const app = createApp({ services, config, health: () => db.query("select 1") });
    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    const base = `http://127.0.0.1:${server.address().port}/api`;
    const register = async (who) => {
      const response = await fetch(base + "/auth/register", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: who, email: who.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "@example.test", password: "MotDePasse-Test-1", acceptTerms: true, dataConsent: "essential" }),
      });
      const body = await response.json();
      assert.equal(response.status, 201, JSON.stringify(body));
      return body.user.id;
    };
    const rootId = await register("Superadmin test");
    const userId = await register("Utilisateur test");
    const billing = services.notificationBilling;
    const adminId = await register("Administrateur test");
    await db.query("update ika_profiles set staff_role = 'ADMIN' where user_id = $1", [adminId]);
    const [adminProfile] = await db.query("select staff_role from ika_profiles where user_id = $1", [adminId]);
    assert.equal(adminProfile?.staff_role, "ADMIN", "le scénario doit réellement utiliser un compte ADMIN");

    // Les opérations financières du portefeuille notifications restent réservées au SUPERADMIN.
    await assert.rejects(billing.adminOverview(adminId), (error) => error.status === 403);
    await assert.rejects(billing.setPrice(adminId, "SMS", { priceXof: 60, enabled: true }), (error) => error.status === 403);
    await assert.rejects(billing.creditManually(adminId, userId, 10, "Crédit non autorisé"), (error) => error.status === 403);

    await billing.setPrice(rootId, "SMS", { priceXof: 60, enabled: true });
    await billing.creditManually(rootId, userId, 100, "Crédit initial test TASK-025");

    // Deux envois simultanés ne peuvent pas réserver deux fois le même solde.
    const concurrent = await Promise.all([billing.reserve(userId, "SMS"), billing.reserve(userId, "SMS")]);
    assert.equal(concurrent.filter((x) => x.reserved).length, 1);
    assert.equal(concurrent.filter((x) => !x.reserved && x.reason === "SOLDE_INSUFFISANT").length, 1);
    const reservation = concurrent.find((x) => x.reserved);
    await assert.rejects(
      billing.reconcileReservation(adminId, reservation.id, { sent: true, reason: "Tentative sans droit" }),
      (error) => error.status === 403,
    );
    assert.equal(await billing.settle(reservation.id, true), true);
    let wallet = await billing.wallet(userId);
    assert.deepEqual([wallet.balanceXof, wallet.reservedXof, wallet.availableXof], [40, 0, 40]);

    // Un envoi vérifié comme non effectué libère la réservation sans débit.
    await billing.setPrice(rootId, "SMS", { priceXof: 20, enabled: true });
    const notSent = await billing.reserve(userId, "SMS");
    assert.equal(notSent.reserved, true);
    await billing.reconcileReservation(rootId, notSent.id, { sent: false, reason: "Fournisseur confirme : aucun envoi" });
    wallet = await billing.wallet(userId);
    assert.deepEqual([wallet.balanceXof, wallet.reservedXof], [40, 0]);

    // Un envoi confirmé lors du rapprochement est débité une seule fois et audité.
    const sent = await billing.reserve(userId, "SMS");
    assert.equal(sent.reserved, true);
    await billing.reconcileReservation(rootId, sent.id, { sent: true, reason: "Fournisseur confirme : message envoyé" });
    wallet = await billing.wallet(userId);
    assert.deepEqual([wallet.balanceXof, wallet.reservedXof, wallet.availableXof], [20, 0, 20]);
    const overview = await billing.adminOverview(rootId);
    assert.equal(overview.pendingReservations.count, 0);
    const [debits] = await db.query("select count(*)::int as count from ika_notification_wallet_ledger where user_id = $1 and entry_type = 'DEBIT'", [userId]);
    assert.equal(debits.count, 2);
    const [audits] = await db.query("select count(*)::int as count from ika_moderation_audit where actor_id = $1 and action = 'NOTIFICATION_RESERVATION_RECONCILED'", [rootId]);
    assert.equal(audits.count, 2);
  } finally {
    server?.closeAllConnections?.();
    server?.close();
    await db.close();
    for (let attempt = 0; ; attempt += 1) {
      try { await admin.query(`drop database if exists ${name}`); break; }
      catch (error) { if (attempt >= 50) throw error; await new Promise((resolve) => setTimeout(resolve, 200)); }
    }
    await admin.close();
  }
});
