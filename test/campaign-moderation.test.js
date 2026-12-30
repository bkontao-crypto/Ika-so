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

const activeAccounts = (overrides = {}) => ({
  ensureProfile: async () => ({ account_status: "ACTIVE", staff_role: "USER", phone_verified_at: new Date() }),
  requirePermission: async (userId, permission) => {
    assert.ok(userId);
    assert.equal(permission, "moderation.review");
    return { staff_role: "MODERATOR" };
  },
  ...overrides,
});
const campaignInput = (overrides = {}) => ({
  name: "Campagne test",
  objective: "Faire connaître un service",
  format: "BANNER",
  content: "Découvrez notre offre.",
  imageUrl: "/media/campagne.jpg",
  destination: { type: "EXTERNAL", value: "https://example.com/offre" },
  placement: "CITY",
  city: "Bamako",
  audience: { accountTypes: ["USER", "AGENCY"] },
  ...overrides,
});

test("soumission : crée une campagne DRAFT, un dossier SUBMITTED et un événement complet", async () => {
  const db = fakeDb([
    [/insert into ika_campaign_moderation_cases/, (_sql, params) => [{ id: "case-1", revision: params[1], status: "SUBMITTED" }]],
  ]);
  const notifications = [];
  const service = createCampaignModeration({
    db, accounts: activeAccounts(), notify: async (...args) => notifications.push(args),
  });

  const result = await service.submit("user-1", campaignInput());

  assert.equal(result.caseId, "case-1");
  assert.equal(result.revision, 1);
  assert.equal(result.status, "SUBMITTED");
  assert.equal(result.campaignStatus, "DRAFT");
  const insert = db.calls.find((call) => /insert into ika_campaigns/.test(call.sql));
  assert.ok(insert);
  assert.equal(insert.params[2], "Découvrez notre offre.");
  assert.equal(insert.params[10], "user-1");
  assert.equal(insert.params[11], "CITY");
  const event = db.calls.find((call) => /insert into ika_campaign_moderation_events/.test(call.sql));
  assert.ok(event);
  const details = JSON.parse(event.params[4]);
  assert.equal(details.objective, "Faire connaître un service");
  assert.equal(details.format, "BANNER");
  assert.equal(details.destination.value, "https://example.com/offre");
  assert.equal(notifications.length, 1, "l'annonceur reçoit un accusé de réception");
});

test("la notification de soumission dirige le Super Admin vers la file des campagnes", async () => {
  const db = fakeDb([
    [/insert into ika_campaign_moderation_cases/, (_sql, params) => [{ id: "case-notify", revision: params[1], status: "SUBMITTED" }]],
    [/select user_id from ika_profiles where staff_role/, () => [{ user_id: "superadmin-1" }]],
  ]);
  const notifications = [];
  const service = createCampaignModeration({
    db, accounts: activeAccounts(), notify: async (...args) => notifications.push(args),
  });

  await service.submit("user-1", campaignInput());

  const staffNotification = notifications.find(([userId, note]) => userId === "superadmin-1" && note.kind === "CAMPAIGN_REVIEW");
  assert.ok(staffNotification, "le personnel actif reçoit la notification de modération");
  assert.equal(staffNotification[1].link, "/owner.html#/campaigns?case=case-notify");
});

test("la soumission téléverse une image vérifiée dans le stockage existant et la rattache à la campagne", async () => {
  const db = fakeDb([
    [/insert into ika_campaign_moderation_cases/, (_sql, params) => [{ id: "case-upload", revision: params[1], status: "SUBMITTED" }]],
  ]);
  const service = createCampaignModeration({ db, accounts: activeAccounts() });
  const result = await service.submit("user-1", campaignInput({
    imageUrl: null,
    imageData: "data:image/png;base64,iVBORw0KGgo=",
  }));
  assert.equal(result.status, "SUBMITTED");
  const stored = db.calls.find((call) => /insert into stored_files/.test(call.sql));
  const campaign = db.calls.find((call) => /insert into ika_campaigns/.test(call.sql));
  assert.ok(stored, "le binaire doit être enregistré dans stored_files");
  assert.equal(campaign.params[4], `/api/media/${stored.params[0]}`);
});

test("la resoumission téléverse le nouveau visuel dans Supabase Storage au lieu de stored_files", async () => {
  const db = fakeDb([
    [/select \* from ika_campaigns/, () => [{
      id: "campaign-1", created_by: "user-1", kind: "SPONSORED", status: "DRAFT",
      name: "Campagne test", content: "Ancien contenu", image_url: "/media/old.jpg",
      link_url: "https://example.com", sponsored_placement: "CITY", sponsored_city: "Bamako",
    }]],
    [/select \* from ika_campaign_moderation_cases/, () => [{
      id: "case-old", revision: 1, status: "CHANGES_REQUESTED",
    }]],
    [/select details from ika_campaign_moderation_events/, () => [{
      details: { objective: "Faire connaître un service", format: "BANNER", destination: { type: "EXTERNAL", value: "https://example.com" }, audience: {} },
    }]],
    [/insert into ika_campaign_moderation_cases/, (_sql, params) => [{ id: "case-new", revision: params[1], status: "SUBMITTED" }]],
  ]);
  const uploads = [];
  const storage = {
    upload: async (input) => {
      uploads.push(input);
      return { objectKey: "campaigns/user-1/campaign-1/11111111-1111-4111-8111-111111111111.png", mimeType: input.mimeType, fileSize: input.buffer.length };
    },
    remove: async () => true,
  };
  const service = createCampaignModeration({ db, accounts: activeAccounts(), mediaStorage: storage });
  const result = await service.resubmit("user-1", "campaign-1", campaignInput({
    imageUrl: null,
    imageData: "data:image/png;base64,iVBORw0KGgo=",
  }));
  assert.equal(result.caseId, "case-new");
  assert.equal(uploads.length, 1);
  assert.equal(uploads[0].ownerId, "user-1");
  assert.equal(uploads[0].campaignId, "campaign-1");
  assert.ok(db.calls.some((call) => /update ika_campaigns/.test(call.sql) && String(call.params[4]).startsWith("/api/campaign-media/user-1/campaign-1/")));
  assert.equal(db.calls.some((call) => /insert into stored_files/.test(call.sql)), false);
});

test("la soumission rejette un faux format image avant de créer une campagne", async () => {
  const db = fakeDb();
  const service = createCampaignModeration({ db, accounts: activeAccounts() });
  await assert.rejects(service.submit("user-1", campaignInput({
    imageUrl: null,
    imageData: "data:image/png;base64,ZmFrZQ==",
  })), /ne correspond pas à son format déclaré/i);
  assert.equal(db.calls.filter((call) => /insert into ika_campaigns/.test(call.sql)).length, 0);
});

test("la soumission refuse les comptes inactifs et les ciblages sensibles avant toute écriture", async () => {
  const db = fakeDb();
  const inactive = createCampaignModeration({ db, accounts: activeAccounts({ ensureProfile: async () => ({ account_status: "RESTRICTED" }) }) });
  await assert.rejects(inactive.submit("user-1", campaignInput()), /compte actif/i);
  const unverified = createCampaignModeration({ db, accounts: activeAccounts({ ensureProfile: async () => ({ account_status: "ACTIVE", phone_verified_at: null }) }) });
  await assert.rejects(unverified.submit("user-1", campaignInput()), /numéro de téléphone/i);
  const service = createCampaignModeration({ db, accounts: activeAccounts() });
  await assert.rejects(service.submit("user-1", campaignInput({ audience: { religion: ["..."] } })), /données personnelles sensibles/i);
  assert.equal(db.calls.filter((call) => /insert into ika_campaigns/.test(call.sql)).length, 0);
});

test("les données tarifaires envoyées par le navigateur sont refusées", async () => {
  const db = fakeDb();
  const service = createCampaignModeration({ db, accounts: activeAccounts() });
  await assert.rejects(service.submit("user-1", campaignInput({ budget: 10000 })), /tarifaire actif/i);
  assert.equal(db.calls.length, 0);
});

test("la première revue attribue un modérateur et la décision exige un motif en cas de refus", async () => {
  const db = fakeDb([
    [/select \* from ika_campaign_moderation_cases where id = \$1 for update/, () => [{
      id: "case-1", campaign_id: "campaign-1", status: "SUBMITTED", reviewer_id: null,
    }]],
    [/select created_by, name from ika_campaigns/, () => [{ created_by: "user-1", name: "Campagne test" }]],
  ]);
  const service = createCampaignModeration({ db, accounts: activeAccounts() });

  const started = await service.startReview("mod-1", "case-1");
  assert.equal(started.status, "IN_REVIEW");
  assert.ok(db.calls.some((call) => /reviewer_id = \$2/.test(call.sql)));

  await assert.rejects(service.decide("mod-1", "case-1", { action: "REJECTED", reason: " " }), /motif détaillé/i);
});

test("un recours doit être traité par un modérateur différent du premier", async () => {
  const state = {
    status: "REJECTED",
    reviewer_id: "mod-1",
    appeal_reviewer_id: null,
    appeal_submitted_at: null,
    campaign_id: "campaign-1",
  };
  const db = fakeDb([
    [/select m\.\*, c\.created_by from ika_campaign_moderation_cases/, () => [{
      id: "case-1", ...state, created_by: "user-1",
    }]],
    [/select \* from ika_campaign_moderation_cases where id = \$1 for update/, () => [{ id: "case-1", ...state }]],
    [/select created_by from ika_campaigns/, () => [{ created_by: "user-1" }]],
  ]);
  const service = createCampaignModeration({ db, accounts: activeAccounts() });

  const appeal = await service.appeal("user-1", "case-1", "Je conteste cette décision.");
  assert.equal(appeal.status, "APPEALED");
  state.status = "APPEALED";
  await assert.rejects(service.startReview("mod-1", "case-1", "APPEAL"), /différent/i);

  const started = await service.startReview("mod-2", "case-1", "APPEAL");
  assert.equal(started.phase, "APPEAL");
  await assert.rejects(service.decideAppeal("mod-1", "case-1", { action: "ACCEPTED", reason: "Motif de décision." }), /différent/i);
});

test("les décisions de recours utilisent un motif et ne réécrivent pas la décision initiale", async () => {
  const db = fakeDb([
    [/select \* from ika_campaign_moderation_cases where id = \$1 for update/, () => [{
      id: "case-1", campaign_id: "campaign-1", status: "APPEALED", reviewer_id: "mod-1",
      appeal_reviewer_id: "mod-2", appeal_submitted_at: new Date(), decision: "REJECTED",
    }]],
    [/select created_by from ika_campaigns/, () => [{ created_by: "user-1" }]],
  ]);
  const notifications = [];
  const service = createCampaignModeration({ db, accounts: activeAccounts(), notify: async (...args) => notifications.push(args) });

  await assert.rejects(service.decideAppeal("mod-2", "case-1", { action: "ACCEPTED", reason: "" }), /motif détaillé/i);
  const result = await service.decideAppeal("mod-2", "case-1", { action: "ACCEPTED", reason: "Le recours est fondé." });
  assert.equal(result.status, "APPEAL_ACCEPTED");
  const update = db.calls.find((call) => /set status = \$2, appeal_reviewer_id/.test(call.sql));
  assert.ok(update);
  assert.equal(update.params[3], "ACCEPTED");
  assert.equal(notifications.length, 1);
});

test("l'accusé de réception de l'annonceur pointe vers le suivi de sa campagne avec l'identifiant du dossier", async () => {
  const db = fakeDb([
    [/insert into ika_campaign_moderation_cases/, (_sql, params) => [{ id: "case-ack", revision: params[1], status: "SUBMITTED" }]],
  ]);
  const notifications = [];
  const service = createCampaignModeration({ db, accounts: activeAccounts(), notify: async (...args) => notifications.push(args) });
  await service.submit("user-1", campaignInput());
  const ack = notifications.find(([userId, note]) => userId === "user-1" && note.kind === "CAMPAIGN_SUBMITTED");
  assert.ok(ack, "l'annonceur reçoit l'accusé de réception");
  assert.equal(ack[1].link, "#/mes-campagnes-publicitaires?case=case-ack");
});

test("l'approbation informe correctement lorsque la campagne payée attend la republication de son annonce", async () => {
  const db = fakeDb([
    [/select \* from ika_campaign_moderation_cases where id = \$1 for update/, () => [{
      id: "case-paid", campaign_id: "campaign-paid", status: "IN_REVIEW", reviewer_id: "moderator-1",
    }]],
    [/select created_by, name from ika_campaigns where id = \$1/, () => [{ created_by: "advertiser-1", name: "Campagne payée" }]],
    [/select c\.id, c\.status, c\.pause_reason/, () => [{
      id: "campaign-paid", status: "PAUSED", pause_reason: "CAMPAIGN_REVIEW",
      pause_started_at: new Date(Date.now() - 60_000), ends_at: new Date(Date.now() + 86_400_000),
      sponsorship_order_id: "order-paid", listing_id: "listing-hidden", order_status: "PAID",
    }]],
    [/select status, visibility, expires_at from ika_listings/, () => [{ status: "PENDING", visibility: "VISIBLE", expires_at: null }]],
    [/select c\.status, c\.pause_reason, o\.status as order_status/, () => [{
      status: "PAUSED", pause_reason: "LISTING_REVIEW", order_status: "PAID",
    }]],
  ]);
  const notifications = [];
  const service = createCampaignModeration({
    db, accounts: activeAccounts(), notify: async (...args) => notifications.push(args),
  });

  const result = await service.decide("moderator-1", "case-paid", { action: "APPROVED" });
  assert.equal(result.resumed, false);
  const notice = notifications.find(([userId, note]) => userId === "advertiser-1" && note.kind === "CAMPAIGN_DECISION");
  assert.ok(notice);
  assert.match(notice[1].body, /déjà payée/);
  assert.match(notice[1].body, /reprendra automatiquement/);
  assert.doesNotMatch(notice[1].body, /tarif sera présenté avant tout paiement/);
});
