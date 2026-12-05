// TASK-030 : outbox et quotas vérifiés sur un PostgreSQL jetable ; aucun fournisseur réel.
import test from "node:test";
import assert from "node:assert/strict";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test PostgreSQL isolé ignoré.";

test("TASK-030 : migration outbox, atomicité, reprises par canal et quotas PostgreSQL partagés", { skip }, async () => {
  assert.match(new URL(url).pathname, /test/i, "la base de référence doit être une base de test");
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const { getConfig } = await import("../server/config.js");
  const { createServices } = await import("../server/services/index.js");
  const { createEngagement } = await import("../server/services/engagement.js");
  const { createNotificationOutbox } = await import("../server/services/notification-outbox.js");
  const { createNotificationQuota } = await import("../server/services/notification-quota.js");

  const name = `ika_test_outbox_${process.pid}_${Date.now()}`;
  const admin = createDb(url);
  await admin.query(`create database ${name}`);
  const target = new URL(url);
  target.pathname = `/${name}`;
  const db = createDb(target.href);
  try {
    await migrate(db, () => {});
    const config = getConfig({ NODE_ENV: "test", DATABASE_URL: target.href, BOOTSTRAP_ADMIN: "false", PAYMENT_PROVIDER: "fake" });
    const services = createServices({ db, config, sendSms: async () => ({}) });
    const registered = await services.accounts.register({
      name: "Test TASK-030", email: `task030-${Date.now()}@example.test`,
      password: "MotDePasse-Test-1", acceptTerms: true, dataConsent: "essential",
    });
    const userId = registered.user.id;

    let smsAttempts = 0;
    const outbox = createNotificationOutbox({
      db,
      workerId: () => "task030-pg-worker",
      deliver: async (_id, _note, { channel }) => {
        if (channel === "EMAIL") return { email: true };
        if (channel === "SMS") {
          smsAttempts += 1;
          return smsAttempts === 1 ? { error: true } : { sms: true };
        }
        return {};
      },
    });
    const engagement = createEngagement({ db, notificationOutbox: outbox }, services.accounts);

    // L'insertion de la notification interne et des tâches externes appartient à la même transaction.
    assert.equal(await engagement.notify(userId, {
      kind: "MESSAGE", title: "Nouveau message", body: "CORPS PRIVÉ À NE PAS COPIER", link: "#/messages",
    }), true);
    const [internal] = await db.query(
      "select id from ika_notifications where user_id = $1 and kind = 'MESSAGE' order by created_at desc limit 1",
      [userId],
    );
    assert.ok(internal?.id);
    const queued = await db.query(
      "select channel, payload, status from ika_notification_outbox where notification_id = $1 order by channel",
      [internal.id],
    );
    assert.deepEqual(queued.map((r) => r.channel), ["EMAIL", "SMS", "WHATSAPP"]);
    assert.ok(queued.every((r) => !JSON.stringify(r.payload).includes("CORPS PRIVÉ")));
    assert.ok(queued.every((r) => r.status === "PENDING"));

    // Le worker traite chaque canal indépendamment et ne renvoie pas l'e-mail après un échec SMS.
    const first = await outbox.flush();
    assert.deepEqual(first, { claimed: 3, sent: 1, skipped: 1, retried: 1, dead: 0 });
    const statuses = await db.query(
      "select channel, status from ika_notification_outbox where notification_id = $1 order by channel",
      [internal.id],
    );
    assert.deepEqual(statuses, [
      { channel: "EMAIL", status: "SENT" },
      { channel: "SMS", status: "PENDING" },
      { channel: "WHATSAPP", status: "SKIPPED" },
    ]);
    await db.query(
      "update ika_notification_outbox set available_at = now() where notification_id = $1 and channel = 'SMS'",
      [internal.id],
    );
    const second = await outbox.flush();
    assert.deepEqual(second, { claimed: 1, sent: 1, skipped: 0, retried: 0, dead: 0 });
    assert.equal(smsAttempts, 2);
    const finalRows = await db.query(
      "select channel, status from ika_notification_outbox where notification_id = $1 order by channel",
      [internal.id],
    );
    assert.deepEqual(finalRows, [
      { channel: "EMAIL", status: "SENT" },
      { channel: "SMS", status: "SENT" },
      { channel: "WHATSAPP", status: "SKIPPED" },
    ]);

    // Réservations concurrentes : le quota est atomique et partagé par la base, pas par le processus.
    const quota = createNotificationQuota({ db });
    const sms = await Promise.all(Array.from({ length: 6 }, () => quota.reserve(userId, "SMS", "MESSAGE")));
    assert.equal(sms.filter((r) => r.reserved).length, 5);
    assert.equal(sms.filter((r) => !r.reserved).length, 1);
    const failedAttempt = sms.find((r) => r.reserved);
    assert.equal(await quota.release(failedAttempt), true);
    assert.equal((await quota.reserve(userId, "SMS", "MESSAGE")).reserved, true);
    assert.equal((await quota.reserve(userId, "SMS", "MESSAGE")).reserved, false);

    const email = await quota.reserve(userId, "EMAIL", "MESSAGE");
    assert.equal(email.reserved, true);
    assert.equal((await quota.reserve(userId, "EMAIL", "MESSAGE")).reserved, false);
    assert.equal((await quota.reserve(userId, "EMAIL", "PAYMENT")).reserved, true);
  } finally {
    await db.close();
    for (let attempt = 0; ; attempt += 1) {
      try { await admin.query(`drop database if exists ${name}`); break; }
      catch (error) {
        if (attempt >= 50) throw error;
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
    }
    await admin.close();
  }
});
