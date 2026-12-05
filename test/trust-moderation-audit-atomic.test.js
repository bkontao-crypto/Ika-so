// TASK-025 : les mutations sensibles Trust/modération doivent partager la transaction de leur audit.
import test from "node:test";
import assert from "node:assert/strict";
import { createTrust } from "../server/services/trust.js";
import { createModeration } from "../server/services/moderation.js";

function fixture({ initialQuery = async () => [], txQuery = async () => [] } = {}) {
  const calls = [];
  let committed = false;
  let rolledBack = false;
  const tx = {
    async query(sql, params = []) {
      calls.push({ scope: "tx", sql, params });
      return txQuery(sql, params);
    },
  };
  const db = {
    async query(sql, params = []) {
      calls.push({ scope: "db", sql, params });
      return initialQuery(sql, params);
    },
    async transaction(fn) {
      try {
        const result = await fn(tx);
        committed = true;
        return result;
      } catch (error) {
        rolledBack = true;
        throw error;
      }
    },
  };
  return { db, calls, tx, committed: () => committed, rolledBack: () => rolledBack };
}

function accounts({ auditError = new Error("audit insert failed") } = {}) {
  return {
    requireStaff: async () => ({ staff_role: "ADMIN" }),
    requirePermission: async () => ({ staff_role: "ADMIN" }),
    audit: async (_actor, _action, _listing, _note, q) => {
      assert.ok(q, "l'audit doit recevoir le client transactionnel");
      if (auditError) throw auditError;
    },
  };
}

const proofRows = [{
  id: "proof-1", owner_id: "owner-1", listing_id: "listing-1",
  kind: "DOCUMENT_FONCIER", status: "PENDING", declared_document: "Titre Foncier",
}];

test("Trust.decideProof : une panne d'audit annule décision et badge dans la transaction", async () => {
  const f = fixture({
    initialQuery: async () => [{ kind: "DOCUMENT_FONCIER" }],
    txQuery: async (sql) => {
      if (sql.includes("select p.id, p.owner_id")) return proofRows;
      if (sql.includes("update ika_proofs")) return [{ id: "proof-1" }];
      if (sql.includes("update ika_listings")) return [{ id: "listing-1" }];
      return [];
    },
  });
  const trust = createTrust({ db: f.db }, accounts());
  await assert.rejects(
    trust.decideProof("staff-1", "proof-1", { action: "ACCEPT", note: "Titre vérifié auprès du service compétent." }),
    /audit insert failed/,
  );
  assert.equal(f.rolledBack(), true);
  assert.equal(f.committed(), false);
  assert.ok(f.calls.some((c) => c.scope === "tx" && c.sql.includes("update ika_proofs")));
  assert.ok(f.calls.some((c) => c.scope === "tx" && c.sql.includes("update ika_listings")));
  assert.ok(!f.calls.some((c) => c.scope === "db" && /update|insert|delete/i.test(c.sql)));
});

test("Trust.revokeBadge : une panne d'audit annule le retrait du badge", async () => {
  const f = fixture({ txQuery: async (sql) => sql.includes("update ika_listings") ? [{ id: "listing-1" }] : [] });
  const trust = createTrust({ db: f.db }, accounts());
  await assert.rejects(trust.revokeBadge("staff-1", { listingId: "listing-1", reason: "Justificatif invalidé." }), /audit insert failed/);
  assert.equal(f.rolledBack(), true);
  assert.equal(f.committed(), false);
  assert.ok(f.calls.some((c) => c.scope === "tx" && c.sql.includes("update ika_listings")));
});

test("Trust.blacklistAdd : une panne d'audit annule la liste noire et les sanctions", async () => {
  const f = fixture({
    txQuery: async (sql) => {
      if (sql.includes("insert into ika_blacklist")) return [{ id: "blacklist-1" }];
      if (sql.includes("select id from ika_users")) return [{ id: "user-1" }];
      return [];
    },
  });
  const trust = createTrust({ db: f.db }, accounts());
  await assert.rejects(
    trust.blacklistAdd("staff-1", { kind: "EMAIL", value: "fraude@example.test", reason: "Fraude confirmée." }),
    /audit insert failed/,
  );
  assert.equal(f.rolledBack(), true);
  assert.equal(f.committed(), false);
  assert.ok(f.calls.some((c) => c.scope === "tx" && c.sql.includes("insert into ika_blacklist")));
  assert.ok(f.calls.some((c) => c.scope === "tx" && c.sql.includes("update ika_profiles")));
  assert.ok(f.calls.some((c) => c.scope === "tx" && c.sql.includes("delete from ika_sessions")));
});

test("Trust.blacklistRemove : une panne d'audit annule la suppression", async () => {
  const f = fixture({ txQuery: async (sql) => sql.includes("delete from ika_blacklist") ? [{ id: "blacklist-1" }] : [] });
  const trust = createTrust({ db: f.db }, accounts());
  await assert.rejects(trust.blacklistRemove("staff-1", "blacklist-1"), /audit insert failed/);
  assert.equal(f.rolledBack(), true);
  assert.equal(f.committed(), false);
});

test("Moderation.dismissReport : une panne d'audit annule le classement du signalement", async () => {
  const f = fixture({ txQuery: async (sql) => sql.includes("update ika_reports") ? [{ id: "report-1" }] : [] });
  const moderation = createModeration({ db: f.db }, accounts(), {});
  await assert.rejects(moderation.dismissReport("staff-1", "report-1"), /audit insert failed/);
  assert.equal(f.rolledBack(), true);
  assert.equal(f.committed(), false);
});

test("Moderation.hideComment : une panne d'audit annule le masquage du commentaire", async () => {
  const f = fixture({ txQuery: async (sql) => sql.includes("update ika_comments") ? [{ id: "comment-1", listing_id: "listing-1" }] : [] });
  const moderation = createModeration({ db: f.db }, accounts(), {});
  await assert.rejects(moderation.hideComment("staff-1", "comment-1"), /audit insert failed/);
  assert.equal(f.rolledBack(), true);
  assert.equal(f.committed(), false);
});

test("Moderation.dismissReport : identifiant inexistant renvoie 404 sans audit", async () => {
  let auditCalled = false;
  const f = fixture();
  const acc = {
    requirePermission: async () => {},
    audit: async () => { auditCalled = true; },
  };
  const moderation = createModeration({ db: f.db }, acc, {});
  await assert.rejects(moderation.dismissReport("staff-1", "missing"), (error) => error.status === 404);
  assert.equal(auditCalled, false);
  assert.equal(f.rolledBack(), true);
});

test("Trust.decideProof : une panne du journal E09 annule la décision et le badge", async () => {
  const f = fixture({
    initialQuery: async () => [{ kind: "DOCUMENT_FONCIER" }],
    txQuery: async (sql) => {
      if (sql.includes("select p.id, p.owner_id")) return proofRows;
      if (sql.includes("update ika_proofs")) return [{ id: "proof-1" }];
      if (sql.includes("update ika_listings")) return [{ id: "listing-1" }];
      return [];
    },
  });
  const e09 = { log: async (_actor, _payload, q) => { assert.equal(q, f.tx); throw new Error("E09 insert failed"); } };
  const trust = createTrust({ db: f.db }, accounts({ auditError: null }), e09);
  await assert.rejects(
    trust.decideProof("staff-1", "proof-1", { action: "ACCEPT", note: "Titre vérifié auprès du service compétent." }),
    /E09 insert failed/,
  );
  assert.equal(f.rolledBack(), true);
  assert.equal(f.committed(), false);
});

test("Moderation.dismissReport : une panne du journal E09 annule le classement", async () => {
  const f = fixture({ txQuery: async (sql) => sql.includes("update ika_reports") ? [{ id: "report-1" }] : [] });
  const e09 = { log: async (_actor, _payload, q) => { assert.equal(q, f.tx); throw new Error("E09 insert failed"); } };
  const moderation = createModeration({ db: f.db }, accounts({ auditError: null }), {}, e09);
  await assert.rejects(moderation.dismissReport("staff-1", "report-1"), /E09 insert failed/);
  assert.equal(f.rolledBack(), true);
  assert.equal(f.committed(), false);
});
