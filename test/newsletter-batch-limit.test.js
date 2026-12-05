import test from "node:test";
import assert from "node:assert/strict";
import { createStats } from "../server/services/stats.js";

function batchHarness(count) {
  const subscribers = Array.from({ length: count }, (_, i) => ({
    user_id: `user-${i + 1}`,
    email: `user-${i + 1}@example.ml`,
  }));
  const deliveries = new Map();
  const sentEmails = [];
  const newsletter = { id: "nl-batch", subject: "Actualités", content: "Contenu", status: "DRAFT" };
  const db = {
    async query(sql, params = []) {
      if (/^update ika_newsletters set sent_at = now\(\)/.test(sql)) {
        if (newsletter.status !== "DRAFT") return [];
        return [{ ...newsletter }];
      }
      if (/^select u\.id as user_id, u\.email/.test(sql)) {
        const eligible = subscribers.filter((s) => {
          const row = deliveries.get(`nl-batch:${s.user_id}`);
          return !row || (row.status === "FAILED" && row.attempts < 3);
        });
        return eligible.slice(0, 500);
      }
      if (/^insert into ika_newsletter_deliveries/.test(sql)) {
        const key = `${params[0]}:${params[1]}`;
        const current = deliveries.get(key);
        if (!current) {
          deliveries.set(key, { status: "SENDING", attempts: 1 });
          return [{ status: "SENDING" }];
        }
        if (current.status === "FAILED" && current.attempts < 3) {
          current.status = "SENDING";
          current.attempts++;
          return [{ status: "SENDING" }];
        }
        return [];
      }
      if (/^select status from ika_newsletter_deliveries/.test(sql)) {
        const row = deliveries.get(`${params[0]}:${params[1]}`);
        return row ? [{ status: row.status }] : [];
      }
      if (/^update ika_newsletter_deliveries set status = 'SENT'/.test(sql)) {
        const row = deliveries.get(`${params[0]}:${params[1]}`);
        row.status = "SENT";
        return [];
      }
      if (/^update ika_newsletter_deliveries set status = \$3/.test(sql)) {
        const row = deliveries.get(`${params[0]}:${params[1]}`);
        row.status = params[2];
        return [];
      }
      if (/^select count\(\*\)::int as count from ika_newsletter_deliveries/.test(sql)) {
        return [{ count: deliveries.size }];
      }
      if (/^select status, count\(\*\)::int as count from ika_newsletter_deliveries/.test(sql)) {
        const counts = {};
        for (const row of deliveries.values()) counts[row.status] = (counts[row.status] ?? 0) + 1;
        return Object.entries(counts).map(([status, count]) => ({ status, count }));
      }
      if (/^select count\(\*\)::int as count\s+from ika_newsletter_optin/.test(sql)) {
        const remaining = subscribers.filter((s) => {
          const row = deliveries.get(`nl-batch:${s.user_id}`);
          return !row || (row.status === "FAILED" && row.attempts < 3);
        }).length;
        return [{ count: remaining }];
      }
      if (/^update ika_newsletters set sent_at = null/.test(sql)) {
        newsletter.status = "DRAFT";
        return [];
      }
      assert.fail("requête inattendue : " + sql);
    },
    async transaction(fn) {
      return fn({ async query(sql, params = []) {
        assert.match(sql, /update ika_newsletters set status/);
        newsletter.status = params[1];
        newsletter.recipients = params[2];
        newsletter.failed = params[3];
        newsletter.last_error = params[4];
        return [];
      } });
    },
  };
  const accounts = {
    async requirePermission(_userId, permission) { assert.equal(permission, "owner.stats"); },
    async audit(_userId, action, _target, _detail, tx) {
      assert.equal(action, "NEWSLETTER_SEND");
      assert.ok(tx);
    },
  };
  const stats = createStats({ db, accounts, sendEmail: async ({ to }) => { sentEmails.push(to); } });
  return { stats, sentEmails, deliveries, newsletter };
}

test("newsletter : plus de 500 abonnés sont traités en lots successifs sans omission ni doublon", async () => {
  const h = batchHarness(501);
  const first = await h.stats.sendNewsletter("root", "nl-batch");
  assert.equal(first.status, "DRAFT");
  assert.equal(first.recipients, 500);
  assert.equal(first.remaining, 1);
  assert.equal(first.retryable, true);
  assert.equal(h.sentEmails.length, 500);

  const second = await h.stats.sendNewsletter("root", "nl-batch");
  assert.equal(second.status, "SENT");
  assert.equal(second.recipients, 501);
  assert.equal(second.remaining, 0);
  assert.equal(second.retryable, false);
  assert.equal(h.sentEmails.length, 501);
  assert.equal(new Set(h.sentEmails).size, 501);
  assert.equal([...h.deliveries.values()].filter((row) => row.status === "SENT").length, 501);
});
