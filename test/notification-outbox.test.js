import test from "node:test";
import assert from "node:assert/strict";
import { createNotificationOutbox } from "../server/services/notification-outbox.js";

function memoryDb() {
  const rows = [];
  return {
    rows,
    async query(sql, params = []) {
      if (sql.includes("update ika_notification_outbox")) {
        const row = rows.find((item) => item.id === params[0] && item.status === "PROCESSING" && item.locked_by === params[1]);
        if (row) {
          row.status = params[2];
          row.last_error_code = params[4];
          row.locked_by = null;
          row.locked_until = null;
          if (params[2] === "SENT") row.sent_at = new Date();
        }
        return row ? [row] : [];
      }
      throw new Error("SQL inattendu : " + sql.slice(0, 80));
    },
    async transaction(fn) {
      return fn({ query: async (sql, params = []) => {
        if (sql.includes("insert into ika_notification_outbox")) {
          const [, notificationId, userId, channel, kind, payload] = params;
          if (!rows.some((r) => r.notification_id === notificationId && r.channel === channel)) {
            rows.push({ id: params[0], notification_id: notificationId, user_id: userId, channel, kind,
              payload: JSON.parse(payload), status: "PENDING", attempts: 0, locked_by: null });
          }
          return [];
        }
        if (sql.includes("with due as")) {
          const [limit, , owner] = params;
          const due = rows.filter((r) => r.status === "PENDING" || r.status === "PROCESSING").slice(0, limit);
          for (const r of due) { r.status = "PROCESSING"; r.attempts += 1; r.locked_by = owner; }
          return due;
        }
        throw new Error("SQL transactionnel inattendu : " + sql.slice(0, 80));
      }});
    },
  };
}

test("outbox: une notification est persistée par canal et dédupliquée par identifiant", async () => {
  const db = memoryDb();
  const outbox = createNotificationOutbox({ db, deliver: async () => ({}), workerId: () => "worker-test" });
  const note = { kind: "MESSAGE", title: "Nouveau message", body: "CONTENU PRIVÉ", link: "#/messages" };
  assert.equal(await outbox.enqueue("user-1", note, "nt-1"), true);
  assert.equal(await outbox.enqueue("user-1", note, "nt-1"), true);
  assert.equal(db.rows.length, 3);
  assert.ok(db.rows.every((r) => !JSON.stringify(r.payload).includes("CONTENU PRIVÉ")));
  assert.deepEqual(db.rows.map((r) => r.channel).sort(), ["EMAIL", "SMS", "WHATSAPP"]);
});

test("outbox: le succès d'un canal est conservé tandis que l'échec d'un autre est repris", async () => {
  const db = memoryDb();
  let smsAttempts = 0;
  const outbox = createNotificationOutbox({
    db, workerId: () => "worker-test",
    deliver: async (_userId, _note, { channel }) => {
      if (channel === "EMAIL") return { email: true };
      if (channel === "SMS") {
        smsAttempts += 1;
        return smsAttempts === 1 ? { error: true } : { sms: true };
      }
      return {};
    },
  });
  await outbox.enqueue("user-2", { kind: "MESSAGE", title: "Nouveau message", body: "secret" }, "nt-2");
  const first = await outbox.flush();
  assert.deepEqual(first, { claimed: 3, sent: 1, skipped: 1, retried: 1, dead: 0 });
  assert.equal(db.rows.find((r) => r.channel === "EMAIL").status, "SENT");
  assert.equal(db.rows.find((r) => r.channel === "SMS").status, "PENDING");
  const second = await outbox.flush();
  assert.deepEqual(second, { claimed: 1, sent: 1, skipped: 0, retried: 0, dead: 0 });
  assert.equal(smsAttempts, 2);
  assert.equal(db.rows.find((r) => r.channel === "EMAIL").attempts, 1);
});

test("outbox: les tâches sont plafonnées et les erreurs terminales ne bouclent pas", async () => {
  const db = memoryDb();
  const outbox = createNotificationOutbox({
    db, workerId: () => "worker-test",
    deliver: async () => ({ error: true }),
  });
  await outbox.enqueue("user-3", { kind: "MESSAGE" }, "nt-3");
  let result;
  for (let i = 0; i < 8; i += 1) result = await outbox.flush({ limit: 1 });
  assert.equal(result.dead, 1);
  assert.equal(db.rows.filter((r) => r.status === "DEAD").length, 1);
});
