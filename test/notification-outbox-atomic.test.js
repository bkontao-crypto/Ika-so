import test from "node:test";
import assert from "node:assert/strict";
import { createEngagement } from "../server/services/engagement.js";

function makeDb({ failOutbox = false } = {}) {
  const events = [];
  return {
    events,
    async query() { throw new Error("La notification doit utiliser la transaction"); },
    async transaction(fn) {
      let committed = false;
      const result = await fn({ query: async (sql, params = []) => {
        if (sql.includes("insert into ika_notifications")) {
          events.push({ type: "internal", transactional: true, params });
          return [{ id: params[0] }];
        }
        if (sql.includes("insert into ika_notification_outbox")) {
          if (failOutbox) throw new Error("outbox indisponible");
          events.push({ type: "outbox", transactional: true, params });
          return [];
        }
        throw new Error("SQL inattendu : " + sql.slice(0, 80));
      }});
      committed = true;
      events.push({ type: "commit", committed });
      return result;
    },
  };
}

test("notification interne et tâches externes sont enregistrées dans une seule transaction", async () => {
  const db = makeDb();
  const outbox = { async enqueueTx(tx, userId, note, notificationId) {
    for (const channel of ["EMAIL", "SMS", "WHATSAPP"]) {
      await tx.query("insert into ika_notification_outbox", [userId, note.kind, notificationId, channel]);
    }
  }};
  const engagement = createEngagement({ db, notificationOutbox: outbox }, {});
  assert.equal(await engagement.notify("user-1", { kind: "MESSAGE", title: "Nouveau message", body: "privé" }), true);
  assert.equal(db.events.filter((e) => e.type === "internal").length, 1);
  assert.equal(db.events.filter((e) => e.type === "outbox").length, 3);
  assert.equal(db.events.at(-1).type, "commit");
  assert.ok(db.events.every((e) => e.type === "commit" || e.transactional));
});

test("une panne d'insertion outbox annule la transaction sans faire échouer l'appelant", async () => {
  const db = makeDb({ failOutbox: true });
  const logged = [];
  const outbox = { async enqueueTx(tx, userId, note, notificationId) {
    await tx.query("insert into ika_notification_outbox", [userId, note.kind, notificationId, "EMAIL"]);
  }};
  const engagement = createEngagement({ db, notificationOutbox: outbox, logger: { error: (...args) => logged.push(args) } }, {});
  assert.equal(await engagement.notify("user-2", { kind: "MESSAGE", title: "Nouveau message" }), false);
  assert.equal(db.events.some((e) => e.type === "commit"), false);
  assert.equal(logged.length, 1);
  assert.equal(logged[0][0], "notification_outbox_enqueue_failed");
});
