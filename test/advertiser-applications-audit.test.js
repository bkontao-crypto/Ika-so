// TASK-025 : décision, éventuel message de demande d'informations et audit atomiques.
import test from "node:test";
import assert from "node:assert/strict";
import { createAdvertiserApplications } from "../server/services/advertiser-applications.js";

const application = { id: "a1", user_id: "u1", status: "PENDING", type: "PARTICULIER", display_role_requested: "Propriétaire direct" };

function harness({ failAudit = false } = {}) {
  const committed = [];
  const db = {
    async query(sql) {
      if (/select \* from ika_advertiser_applications/.test(sql)) return [{ ...application }];
      return [];
    },
    async transaction(callback) {
      const pending = [];
      const tx = { async query(sql, params = []) {
        pending.push({ sql, params });
        if (/select \\* from ika_advertiser_applications/.test(sql)) return [{ ...application }];
        return [];
      } };
      const result = await callback(tx);
      committed.push(...pending);
      return result;
    },
  };
  const accounts = {
    async requirePermission(_id, permission) {
      assert.equal(permission, "moderation.review");
    },
    async audit(_id, action, listingId, note, tx) {
      assert.equal(listingId, null);
      assert.ok(note.includes("u1"));
      assert.ok(tx, "l'audit doit recevoir la transaction métier");
      await tx.query("insert into ika_audit (action) values ($1)", [action]);
      if (failAudit) throw new Error("audit indisponible");
    },
  };
  return { service: createAdvertiserApplications({ db, accounts }), committed };
}

for (const [action, note, expectedStatus] of [
  ["APPROVE", "", "APPROVED"],
  ["REJECT", "Motif de refus.", "REJECTED"],
  ["NEED_INFO", "Informations manquantes.", "ADDITIONAL_INFO_REQUIRED"],
]) {
  test(`décision annonceur ${action} : mutation et audit partagent une transaction`, async () => {
    const h = harness();
    const result = await h.service.decide("staff", "a1", { action, note });
    assert.equal(result.status, expectedStatus);
    assert.ok(h.committed.some((q) => /update ika_advertiser_applications/.test(q.sql)));
    assert.ok(h.committed.some((q) => /insert into ika_audit/.test(q.sql)));
    if (action === "APPROVE") assert.ok(h.committed.some((q) => /update ika_profiles/.test(q.sql)));
    if (action === "NEED_INFO") assert.ok(h.committed.some((q) => /insert into ika_advertiser_app_messages/.test(q.sql)));
  });

  test(`décision annonceur ${action} : un échec d'audit annule toutes les écritures`, async () => {
    const h = harness({ failAudit: true });
    await assert.rejects(h.service.decide("staff", "a1", { action, note }), /audit indisponible/);
    assert.deepEqual(h.committed, []);
  });
}
