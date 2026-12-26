import test from "node:test";
import assert from "node:assert/strict";
import { createCampaignModeration } from "../server/services/campaign-moderation.js";

function fakeDb(handlers = []) {
  const calls = [];
  const query = async (sql, params = []) => {
    calls.push({ sql, params });
    for (const [pattern, fn] of handlers) if (pattern.test(sql)) return fn(sql, params);
    return [];
  };
  return { calls, query, transaction: async (fn) => fn({ query }) };
}

function accounts() {
  return { requirePermission: async (_userId, permission) => {
    assert.equal(permission, "moderation.review");
    return {};
  } };
}

test("une campagne payée en pause de révision reprend automatiquement après approbation", async () => {
  const pauseStartedAt = new Date(Date.now() - 60_000);
  const endsAt = new Date(Date.now() + 3 * 86_400_000);
  const db = fakeDb([
    [/select \* from ika_campaign_moderation_cases where id = \$1 for update/, () => [{
      id: "case-1", campaign_id: "campaign-1", status: "IN_REVIEW", reviewer_id: "moderator-1",
    }]],
    [/select created_by, name from ika_campaigns/, () => [{ created_by: "advertiser-1", name: "Campagne" }]],
    [/select c\.id, c\.status, c\.pause_reason/, () => [{
      id: "campaign-1", status: "PAUSED", pause_reason: "CAMPAIGN_REVIEW",
      pause_started_at: pauseStartedAt, ends_at: endsAt, sponsorship_order_id: "order-1",
      listing_id: null, order_status: "ACTIVATED",
    }]],
    [/update ika_campaigns c/, () => [{ ends_at: new Date(endsAt.getTime() + 60_000), paused_duration_ms: 60_000 }]],
  ]);
  const service = createCampaignModeration({ db, accounts: accounts() });
  const result = await service.decide("moderator-1", "case-1", { action: "APPROVED" });

  assert.equal(result.status, "APPROVED");
  assert.equal(result.resumed, true);
  const resume = db.calls.find(({ sql }) => /update ika_campaigns c/.test(sql));
  assert.ok(resume);
  assert.match(resume.sql, /pause_reason = 'CAMPAIGN_REVIEW'/);
  const event = db.calls.find(({ sql, params }) => /insert into ika_campaign_automation_events/.test(sql) && params[2] === "RESUMED_CAMPAIGN_REVIEW");
  assert.ok(event, "la reprise automatique est journalisée");
});

test("une campagne mise en pause manuellement n'est pas relancée par une approbation", async () => {
  const db = fakeDb([
    [/select \* from ika_campaign_moderation_cases where id = \$1 for update/, () => [{
      id: "case-2", campaign_id: "campaign-2", status: "IN_REVIEW", reviewer_id: "moderator-1",
    }]],
    [/select created_by, name from ika_campaigns/, () => [{ created_by: "advertiser-1", name: "Campagne manuelle" }]],
    [/select c\.id, c\.status, c\.pause_reason/, () => [{
      id: "campaign-2", status: "PAUSED", pause_reason: "MANUAL",
      pause_started_at: new Date(Date.now() - 60_000), ends_at: new Date(Date.now() + 86_400_000),
      sponsorship_order_id: "order-2", listing_id: null, order_status: "ACTIVATED",
    }]],
  ]);
  const service = createCampaignModeration({ db, accounts: accounts() });
  const result = await service.decide("moderator-1", "case-2", { action: "APPROVED" });
  assert.equal(result.resumed, false);
  assert.equal(db.calls.some(({ sql }) => /update ika_campaigns c/.test(sql)), false);
});
