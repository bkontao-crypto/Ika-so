import test from "node:test";
import assert from "node:assert/strict";
import { createTrust } from "../server/services/trust.js";
import { createModeration } from "../server/services/moderation.js";

function harness({ failModerationAudit = false, missingTarget = false, proofKind = "DOCUMENT_FONCIER" } = {}) {
  const outside = [];
  const inside = [];
  let transactions = 0;
  const query = async (sql, params = []) => {
    outside.push({ sql, params });
    if (sql.includes("select p.id, p.owner_id, p.listing_id, p.kind from ika_proofs")) {
      return [{ id: "pf1", owner_id: "owner1", listing_id: "listing1", kind: proofKind }];
    }
    return [];
  };
  const txQuery = async (sql, params = []) => {
    inside.push({ sql, params });
    if (sql.includes("select p.id, p.owner_id, p.listing_id, p.kind, p.status")) return [{ id: "pf1", owner_id: "owner1", listing_id: "listing1", kind: proofKind, status: "PENDING", declared_document: "Titre Foncier" }];
    if (sql.includes("update ika_proofs")) return missingTarget ? [] : [{ id: "pf1" }];
    if (sql.includes("update ika_listings set document_verified_at")) return missingTarget ? [] : [{ id: "listing1" }];
    if (sql.includes("update ika_listings set document_verified_at = null")) return missingTarget ? [] : [{ id: "listing1" }];
    if (sql.includes("select user_id from ika_profiles where user_id = $1 for update")) return [{ user_id: "owner1" }];
    if (sql.includes("select id from ika_proofs where owner_id")) return [{ id: "pf1" }];
    if (sql.includes("update ika_profiles set agency_verified_at")) return missingTarget ? [] : [{ user_id: "owner1" }];
    if (sql.includes("insert into ika_blacklist")) return [{ id: "bl1" }];
    if (sql.includes("select id from ika_users")) return [{ id: "user2" }];
    if (sql.includes("delete from ika_blacklist")) return missingTarget ? [] : [{ id: "bl1" }];
    if (sql.includes("update ika_reports")) return missingTarget ? [] : [{ id: "report1" }];
    if (sql.includes("select id, status from ika_reports")) return [];
    if (sql.includes("update ika_comments")) return missingTarget ? [] : [{ id: "comment1", listing_id: "listing1" }];
    if (sql.includes("insert into ika_audit")) return [{ id: "audit1" }];
    if (sql.includes("insert into ika_moderation_audit")) {
      if (failModerationAudit) throw new Error("audit E09 indisponible");
      return [{ id: 1 }];
    }
    return [];
  };
  const db = {
    query,
    transaction: async (fn) => {
      transactions += 1;
      return fn({ query: txQuery });
    },
  };
  const accounts = {
    requireStaff: async () => ({}),
    requirePermission: async () => ({}),
    audit: async (actor, action, target, note, q) => {
      assert.ok(q, "l'audit historique doit utiliser le client transactionnel");
      return q.query("insert into ika_audit (actor_id, action, listing_id, note) values ($1,$2,$3,$4)", [actor, action, target, note]);
    },
  };
  const moderationAudit = {
    log: async (actor, details, q) => {
      assert.ok(q, "le journal E09 doit utiliser le client transactionnel");
      return q.query("insert into ika_moderation_audit (actor_id, action, target_type, target_id, details) values ($1,$2,$3,$4,$5)", [actor, details.action, details.targetType, details.targetId, details.details]);
    },
  };
  return { db, accounts, moderationAudit, outside, inside, get transactions() { return transactions; } };
}

test("TASK-025 trust.decideProof : preuve, badge et deux journaux partagent une transaction", async () => {
  const h = harness();
  const trust = createTrust({ db: h.db }, h.accounts, h.moderationAudit);
  const out = await trust.decideProof("staff1", "pf1", { action: "ACCEPT", note: "Titre contrôlé" });
  assert.deepEqual(out, { ok: true, ownerId: "owner1", listingId: "listing1" });
  assert.equal(h.transactions, 1);
  assert.equal(h.outside.length, 1, "seule la lecture préalable du type de pièce est hors transaction");
  assert.ok(h.inside.some((q) => q.sql.includes("update ika_proofs")));
  assert.ok(h.inside.some((q) => q.sql.includes("update ika_listings set document_verified_at")));
  assert.ok(h.inside.some((q) => q.sql.includes("insert into ika_audit")));
  assert.ok(h.inside.some((q) => q.sql.includes("insert into ika_moderation_audit")));
});

test("TASK-025 trust.decideProof : une panne du journal E09 fait échouer toute l'opération", async () => {
  const h = harness({ failModerationAudit: true });
  const trust = createTrust({ db: h.db }, h.accounts, h.moderationAudit);
  await assert.rejects(
    trust.decideProof("staff1", "pf1", { action: "ACCEPT", note: "Titre contrôlé" }),
    /audit E09 indisponible/,
  );
  assert.equal(h.transactions, 1);
  assert.ok(h.inside.some((q) => q.sql.includes("update ika_proofs")));
  assert.ok(h.inside.some((q) => q.sql.includes("insert into ika_moderation_audit")));
});

test("TASK-025 trust.revokeBadge : cible inexistante refusée sans audit", async () => {
  const h = harness({ missingTarget: true });
  const trust = createTrust({ db: h.db }, h.accounts, h.moderationAudit);
  await assert.rejects(trust.revokeBadge("staff1", { listingId: "missing", reason: "Fraude confirmée" }), (e) => e.status === 404);
  assert.equal(h.transactions, 1);
  assert.equal(h.inside.some((q) => q.sql.includes("insert into ika_audit") || q.sql.includes("insert into ika_moderation_audit")), false);
});

test("TASK-025 trust.blacklistAdd : ajout, sanctions, sessions et audits partagent une transaction", async () => {
  const h = harness();
  const trust = createTrust({ db: h.db }, h.accounts, h.moderationAudit);
  assert.deepEqual(await trust.blacklistAdd("staff1", { kind: "EMAIL", value: "user@example.test", reason: "Fraude signalée" }), { id: "bl1" });
  assert.equal(h.transactions, 1);
  assert.equal(h.outside.length, 0);
  assert.ok(h.inside.some((q) => q.sql.includes("insert into ika_blacklist")));
  assert.ok(h.inside.some((q) => q.sql.includes("update ika_profiles")));
  assert.ok(h.inside.some((q) => q.sql.includes("delete from ika_sessions")));
  assert.ok(h.inside.some((q) => q.sql.includes("insert into ika_audit")));
  assert.ok(h.inside.some((q) => q.sql.includes("insert into ika_moderation_audit")));
});

test("TASK-025 trust.blacklistRemove : entrée absente renvoie 404 sans audit", async () => {
  const h = harness({ missingTarget: true });
  const trust = createTrust({ db: h.db }, h.accounts, h.moderationAudit);
  await assert.rejects(trust.blacklistRemove("staff1", "missing"), (e) => e.status === 404);
  assert.equal(h.transactions, 1);
  assert.equal(h.inside.some((q) => q.sql.includes("insert into ika_audit") || q.sql.includes("insert into ika_moderation_audit")), false);
});

test("TASK-025 moderation.dismissReport : signalement absent ou déjà traité refusé", async () => {
  const h = harness({ missingTarget: true });
  const moderation = createModeration({ db: h.db }, h.accounts, {}, h.moderationAudit);
  await assert.rejects(moderation.dismissReport("staff1", "missing"), (e) => e.status === 404);
  assert.equal(h.transactions, 1);
  assert.equal(h.inside.some((q) => q.sql.includes("insert into ika_audit") || q.sql.includes("insert into ika_moderation_audit")), false);
});

test("TASK-025 moderation.dismissReport : classement et audits atomiques", async () => {
  const h = harness();
  const moderation = createModeration({ db: h.db }, h.accounts, {}, h.moderationAudit);
  assert.deepEqual(await moderation.dismissReport("staff1", "report1"), { ok: true });
  assert.equal(h.transactions, 1);
  assert.ok(h.inside.some((q) => q.sql.includes("update ika_reports")));
  assert.ok(h.inside.some((q) => q.sql.includes("insert into ika_audit")));
  assert.ok(h.inside.some((q) => q.sql.includes("insert into ika_moderation_audit")));
});

test("TASK-025 moderation.hideComment : masquage et audits atomiques", async () => {
  const h = harness();
  const moderation = createModeration({ db: h.db }, h.accounts, {}, h.moderationAudit);
  assert.deepEqual(await moderation.hideComment("staff1", "comment1"), { ok: true, listingId: "listing1" });
  assert.equal(h.transactions, 1);
  assert.ok(h.inside.some((q) => q.sql.includes("update ika_comments")));
  assert.ok(h.inside.some((q) => q.sql.includes("insert into ika_audit")));
  assert.ok(h.inside.some((q) => q.sql.includes("insert into ika_moderation_audit")));
});

test("TASK-025 trust.decideProof : le contrôle RCCM verrouille le profil avant de vérifier le dernier dépôt", async () => {
  const h = harness({ proofKind: "AGENCE" });
  const trust = createTrust({ db: h.db }, h.accounts, h.moderationAudit);
  const out = await trust.decideProof("staff1", "pf1", { action: "ACCEPT", note: "RCCM vérifié", agencyName: "Agence test" });
  assert.equal(out.ok, true);
  const profileLock = h.inside.findIndex((q) => q.sql.includes("select user_id from ika_profiles where user_id = $1 for update"));
  const latestCheck = h.inside.findIndex((q) => q.sql.includes("select id from ika_proofs where owner_id"));
  assert.ok(profileLock >= 0 && latestCheck > profileLock, "le profil est verrouillé avant le contrôle du RCCM le plus récent");
});
test("TASK-025 moderation.dismissReport : une panne du journal E09 fait échouer la transaction", async () => {
  const h = harness({ failModerationAudit: true });
  const moderation = createModeration({ db: h.db }, h.accounts, {}, h.moderationAudit);
  await assert.rejects(moderation.dismissReport("staff1", "report1"), /audit E09 indisponible/);
  assert.equal(h.transactions, 1);
  assert.ok(h.inside.some((q) => q.sql.includes("update ika_reports")));
});
test("TASK-025 moderation.hideComment : une panne du journal E09 fait échouer la transaction", async () => {
  const h = harness({ failModerationAudit: true });
  const moderation = createModeration({ db: h.db }, h.accounts, {}, h.moderationAudit);
  await assert.rejects(moderation.hideComment("staff1", "comment1"), /audit E09 indisponible/);
  assert.equal(h.transactions, 1);
  assert.ok(h.inside.some((q) => q.sql.includes("update ika_comments")));
});
