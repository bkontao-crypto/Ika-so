import test from "node:test";
import assert from "node:assert/strict";
import { createNotificationQuota } from "../server/services/notification-quota.js";

function quotaDb() {
  const rows = new Map();
  return {
    rows,
    async query(sql, params = []) {
      if (sql.includes("insert into ika_notification_rate_limits")) {
        const [userId, channel, quotaKey, limit] = params;
        const windowStart = channel === "EMAIL" ? "2026-12-05T14:00:00.000Z" : "2026-12-05T00:00:00.000Z";
        const key = [userId, channel, quotaKey, windowStart].join(":");
        const used = rows.get(key) ?? 0;
        if (used >= limit) return [];
        rows.set(key, used + 1);
        return [{ window_start: windowStart }];
      }
      if (sql.includes("update ika_notification_rate_limits")) {
        const [userId, channel, quotaKey, windowStart] = params;
        const key = [userId, channel, quotaKey, windowStart].join(":");
        const used = rows.get(key) ?? 0;
        if (!used) return [];
        rows.set(key, Math.max(0, used - 1));
        return [{ used: rows.get(key) }];
      }
      throw new Error("SQL inattendu : " + sql.slice(0, 80));
    },
  };
}

test("quota partagé : un e-mail par heure et par type", async () => {
  const db = quotaDb();
  const quota = createNotificationQuota({ db });
  assert.equal((await quota.reserve("u1", "EMAIL", "MESSAGE")).reserved, true);
  assert.equal((await quota.reserve("u1", "EMAIL", "MESSAGE")).reserved, false);
  assert.equal((await quota.reserve("u1", "EMAIL", "PAYMENT")).reserved, true);
});

test("quota partagé : cinq SMS par jour et par utilisateur, échec libérable", async () => {
  const db = quotaDb();
  const quota = createNotificationQuota({ db });
  const first = await quota.reserve("u2", "SMS", "MESSAGE");
  assert.equal(first.reserved, true);
  await quota.release(first);
  for (let i = 0; i < 5; i += 1) assert.equal((await quota.reserve("u2", "SMS", "MESSAGE")).reserved, true);
  assert.equal((await quota.reserve("u2", "SMS", "MESSAGE")).reserved, false);
});

test("quota WhatsApp : la facturation et la règle Premium restent gérées par le notifier existant", async () => {
  const quota = createNotificationQuota({ db: quotaDb() });
  assert.deepEqual(await quota.reserve("u3", "WHATSAPP", "PREMIUM"), { reserved: true, unlimited: true });
});
