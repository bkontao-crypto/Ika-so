import test from "node:test";
import assert from "node:assert/strict";
import { createEngagement } from "../server/services/engagement.js";

function fixture({ failThreadUpdate = false, failNotification = false } = {}) {
  const state = { queries: [], messages: [], threads: [], notifications: [], transactions: 0, committed: 0 };
  const db = {
    async query(sql, params = []) {
      state.queries.push({ sql, params, transactional: false });
      if (sql.includes("select blocker_id from ika_user_blocks")) return [];
      if (sql.includes("count(*)::int as n from ika_messages")) return [{ n: 0 }];
      if (sql.includes("select id, owner_id, title, status, visibility, expires_at from ika_listings")) {
        return [{ id: "listing-1", owner_id: "owner-1", title: "Maison Bamako", status: "PUBLISHED", visibility: "PUBLIC", expires_at: null }];
      }
      if (sql.includes("insert into ika_notifications")) {
        if (failNotification) throw new Error("notification storage unavailable");
        state.notifications.push(params);
        return [{ id: params[0] }];
      }
      return [];
    },
    async transaction(fn) {
      state.transactions += 1;
      const tx = {
        async query(sql, params = []) {
          state.queries.push({ sql, params, transactional: true });
          if (sql.includes("insert into ika_threads")) {
            const row = { id: params[0], listing_id: params[1], owner_id: params[2], visitor_id: params[3] };
            state.threads.push(row);
            return [row];
          }
          if (sql.includes("insert into ika_messages")) {
            state.messages.push({ id: params[0], thread_id: params[1], sender_id: params[2], body: params[3] });
            return [];
          }
          if (sql.includes("update ika_threads set last_message_at")) {
            if (failThreadUpdate) throw new Error("thread update failed");
            return [];
          }
          return [];
        },
      };
      const before = {
        threads: [...state.threads],
        messages: [...state.messages],
        notifications: [...state.notifications],
      };
      try {
        const result = await fn(tx);
        state.committed += 1;
        return result;
      } catch (error) {
        state.threads = before.threads;
        state.messages = before.messages;
        state.notifications = before.notifications;
        throw error;
      }
    },
  };
  const accounts = {
    async ensureProfile(userId) { return { user_id: userId }; },
    assertCanPublish() {},
  };
  return { engagement: createEngagement({ db, notifiers: [] }, accounts), state };
}

test("messagerie : création du fil, insertion du message et mise à jour du fil sont atomiques", async () => {
  const h = fixture();
  const result = await h.engagement.sendToListing("visitor-1", "listing-1", "Bonjour, le bien est-il disponible ?");
  assert.equal(result.threadId, h.state.threads[0].id);
  assert.equal(h.state.transactions, 1);
  assert.equal(h.state.committed, 1);
  assert.equal(h.state.messages.length, 1);
  assert.ok(h.state.queries.filter((q) => q.transactional).some((q) => q.sql.includes("insert into ika_threads")));
  assert.ok(h.state.queries.filter((q) => q.transactional).some((q) => q.sql.includes("insert into ika_messages")));
  assert.ok(h.state.queries.filter((q) => q.transactional).some((q) => q.sql.includes("update ika_threads")));
  assert.equal(h.state.notifications.length, 1);
});

test("messagerie : si la mise à jour du fil échoue, aucune notification n'est créée", async () => {
  const h = fixture({ failThreadUpdate: true });
  await assert.rejects(h.engagement.sendToListing("visitor-1", "listing-1", "Bonjour"), /thread update failed/);
  assert.equal(h.state.transactions, 1);
  assert.equal(h.state.committed, 0);
  assert.equal(h.state.notifications.length, 0);
  assert.equal(h.state.messages.length, 0, "le message doit être annulé avec la transaction");
  assert.equal(h.state.threads.length, 0, "le fil doit être annulé avec la transaction");
});

test("messagerie : une panne de notification après commit ne transforme pas l'envoi en échec", async () => {
  const h = fixture({ failNotification: true });
  const result = await h.engagement.sendToListing("visitor-1", "listing-1", "Bonjour");
  assert.equal(result.threadId, h.state.threads[0].id);
  assert.equal(h.state.committed, 1);
  assert.equal(h.state.messages.length, 1);
});
