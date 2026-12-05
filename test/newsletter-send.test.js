import test from "node:test";
import assert from "node:assert/strict";
import { createStats } from "../server/services/stats.js";

const makeAccounts = () => ({
  requirePermission: async () => {},
  audit: async () => {},
});

test("newsletter: libère la réservation si la lecture des abonnés échoue avant tout envoi", async () => {
  const calls = [];
  const original = new Error("database temporarily unavailable");
  const db = {
    async query(sql, params = []) {
      calls.push({ sql, params });
      if (/update ika_newsletters set sent_at = now\(\)/i.test(sql)) {
        return [{ id: "nl_test", subject: "Actualités", content: "Bonjour" }];
      }
      if (/select u\.id as user_id, u\.email from ika_newsletter_optin/i.test(sql)) throw original;
      if (/update ika_newsletters set sent_at = null/i.test(sql)) return [];
      throw new Error("Unexpected SQL: " + sql);
    },
  };
  let sends = 0;
  const stats = createStats({
    db,
    accounts: makeAccounts(),
    sendEmail: async () => { sends += 1; },
  });

  await assert.rejects(stats.sendNewsletter("admin-1", "nl_test"), (error) => error === original);

  assert.equal(sends, 0, "aucun e-mail ne doit partir avant la lecture des abonnés");
  const release = calls.find((call) => /update ika_newsletters set sent_at = null/i.test(call.sql));
  assert.ok(release, "la réservation doit être libérée");
  assert.equal(release.params[0], "nl_test");
  assert.match(release.params[1], /Impossible de charger les abonnés consentants/);
});

test("newsletter: conserve l'erreur de lecture si la libération de la réservation échoue", async () => {
  const original = new Error("subscriber query failed");
  const db = {
    async query(sql) {
      if (/update ika_newsletters set sent_at = now\(\)/i.test(sql)) {
        return [{ id: "nl_test", subject: "Actualités", content: "Bonjour" }];
      }
      if (/select u\.id as user_id, u\.email from ika_newsletter_optin/i.test(sql)) throw original;
      if (/update ika_newsletters set sent_at = null/i.test(sql)) throw new Error("release failed");
      throw new Error("Unexpected SQL: " + sql);
    },
  };
  const stats = createStats({ db, accounts: makeAccounts(), sendEmail: async () => {} });

  await assert.rejects(stats.sendNewsletter("admin-1", "nl_test"), (error) => error === original);
});
