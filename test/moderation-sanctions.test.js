import test from "node:test";
import assert from "node:assert/strict";
import { createModeration } from "../server/services/moderation.js";

function fixture({ actorRole = "MODERATOR", targetRole = "USER" } = {}) {
  const calls = [];
  const audits = [];
  const tx = {
    async query(sql, params = []) {
      calls.push({ sql, params, transactional: true });
      return [];
    },
  };
  const db = {
    async query(sql, params = []) {
      calls.push({ sql, params, transactional: false });
      if (sql.includes("select staff_role from ika_profiles where user_id = $1")) return [{ staff_role: targetRole }];
      return [];
    },
    async transaction(fn) {
      calls.push({ transactionStarted: true });
      const out = await fn(tx);
      calls.push({ transactionCommitted: true });
      return out;
    },
  };
  const accounts = {
    async requirePermission(userId, permission) {
      assert.equal(permission, "moderation.restrict");
      return { user_id: userId, staff_role: actorRole, account_status: "ACTIVE" };
    },
    async audit(userId, action, listingId, note, transaction) {
      audits.push({ userId, action, listingId, note, transaction });
      calls.push({ audit: true, transactional: Boolean(transaction) });
    },
  };
  return { service: createModeration({ db }, accounts, {}), calls, audits, tx };
}

test("sanction : un MODERATOR peut restreindre un USER mais ne peut pas le bannir ni sanctionner un rang égal", async () => {
  const allowed = fixture({ actorRole: "MODERATOR", targetRole: "USER" });
  await allowed.service.setAccountStatus("mod", "user", "RESTRICTED", "Publication frauduleuse");
  assert.ok(allowed.calls.some((x) => x.transactionStarted));
  assert.ok(allowed.calls.some((x) => x.transactional && /update ika_profiles set account_status/.test(x.sql)));
  assert.equal(allowed.audits.length, 1);
  assert.equal(allowed.audits[0].action, "SANCTION");
  assert.equal(allowed.audits[0].transaction, allowed.tx);

  const ban = fixture({ actorRole: "MODERATOR", targetRole: "USER" });
  await assert.rejects(ban.service.setAccountStatus("mod", "user", "BANNED", "Fraude"), /administrateur/);
  assert.equal(ban.calls.some((x) => x.transactionStarted), false);

  const equalRank = fixture({ actorRole: "MODERATOR", targetRole: "MODERATOR" });
  await assert.rejects(equalRank.service.setAccountStatus("mod", "other-mod", "RESTRICTED", "Contrôle"), /rang égal ou supérieur/);
  assert.equal(equalRank.calls.some((x) => x.transactionStarted), false);
});

test("sanction : le bannissement ADMIN masque les annonces, ferme les sessions et journalise dans la même transaction", async () => {
  const f = fixture({ actorRole: "ADMIN", targetRole: "USER" });
  await f.service.setAccountStatus("admin", "user", "BANNED", "Usurpation confirmée");
  const txCalls = f.calls.filter((x) => x.transactional);
  assert.ok(txCalls.some((x) => /update ika_profiles set account_status/.test(x.sql)));
  assert.ok(txCalls.some((x) => /update ika_listings/.test(x.sql) && /visibility = 'HIDDEN'/.test(x.sql)));
  assert.ok(txCalls.some((x) => /delete from ika_sessions/.test(x.sql)));
  assert.equal(f.audits.length, 1);
  assert.equal(f.audits[0].action, "SANCTION");
  assert.equal(f.audits[0].transaction, f.tx);
  assert.ok(f.calls.some((x) => x.transactionCommitted));
});

test("sanction : une date échue ou supérieure à dix ans est refusée avant toute transaction", async () => {
  const past = fixture();
  await assert.rejects(past.service.setAccountStatus("mod", "user", "RESTRICTED", "Motif", "2020-01-01"), /futur/);
  assert.equal(past.calls.some((x) => x.transactionStarted), false);

  const tooLong = fixture();
  const far = new Date(Date.now() + 3661 * 86_400_000).toISOString();
  await assert.rejects(tooLong.service.setAccountStatus("mod", "user", "RESTRICTED", "Motif", far), /10 ans/);
  assert.equal(tooLong.calls.some((x) => x.transactionStarted), false);
});
