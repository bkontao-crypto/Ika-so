import test from "node:test";
import assert from "node:assert/strict";
import { createCampaignModeration } from "../server/services/campaign-moderation.js";

const PNG_DATA = "data:image/png;base64,iVBORw0KGgo=";
const accounts = {
  ensureProfile: async () => ({ account_status: "ACTIVE", staff_role: "USER", phone_verified_at: new Date() }),
  requirePermission: async () => ({ staff_role: "MODERATOR" }),
};
const input = {
  name: "Campagne test",
  objective: "Faire connaître un service",
  format: "BANNER",
  content: "Découvrez notre offre.",
  imageUrl: null,
  imageData: PNG_DATA,
  destination: { type: "EXTERNAL", value: "https://example.com/offre" },
  placement: "CITY",
  city: "Bamako",
};

function makeDb({ transaction } = {}) {
  const calls = [];
  const query = async (sql, params = []) => {
    calls.push({ sql, params });
    if (/insert into ika_campaign_moderation_cases/.test(sql)) {
      return [{ id: "case-1", revision: params[1], status: "SUBMITTED" }];
    }
    return [];
  };
  return { calls, query, transaction: transaction ?? (async (fn) => fn({ query })) };
}

test("la soumission utilise Supabase Storage avec l'identité réelle de l'annonceur et de la campagne", async () => {
  const db = makeDb();
  const uploads = [];
  const storage = {
    upload: async (args) => {
      uploads.push(args);
      return { objectKey: `campaigns/${args.ownerId}/${args.campaignId}/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.png`, fileSize: 12, mimeType: "image/png" };
    },
    remove: async () => true,
  };
  const service = createCampaignModeration({ db, accounts, mediaStorage: storage });
  const result = await service.submit("user-123", input);
  assert.equal(result.status, "SUBMITTED");
  assert.equal(uploads.length, 1);
  assert.equal(uploads[0].ownerId, "user-123");
  assert.match(uploads[0].campaignId, /^cp_[0-9a-f-]{36}$/);
  assert.equal(uploads[0].mimeType, "image/png");
  const campaign = db.calls.find(({ sql }) => /insert into ika_campaigns/.test(sql));
  assert.match(campaign.params[4], /^\/api\/campaign-media\/user-123\/cp_[0-9a-f-]{36}\/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa\.png$/);
  assert.equal(db.calls.some(({ sql }) => /insert into stored_files/.test(sql)), false);
});

test("le fichier Supabase est supprimé si la transaction de création de campagne échoue", async () => {
  const db = makeDb({ transaction: async (fn) => {
    await fn({ query: async (sql, params = []) => /insert into ika_campaign_moderation_cases/.test(sql)
      ? [{ id: "case-1", revision: params[1], status: "SUBMITTED" }] : [] });
    throw new Error("rollback");
  } });
  const removed = [];
  const storage = {
    upload: async ({ ownerId, campaignId }) => ({ objectKey: `campaigns/${ownerId}/${campaignId}/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.png` }),
    remove: async (args) => { removed.push(args); },
  };
  const service = createCampaignModeration({ db, accounts, mediaStorage: storage });
  await assert.rejects(service.submit("user-123", input), /rollback/);
  assert.equal(removed.length, 1);
  assert.equal(removed[0].ownerId, "user-123");
  assert.match(removed[0].campaignId, /^cp_/);
});

test("la lecture publique exige une campagne active, payée, dans sa période et son visuel exact", async () => {
  const now = new Date();
  let downloaded = null;
  const db = makeDb();
  db.query = async (_sql, params) => [{
    created_by: params[1],
    status: "ACTIVE",
    starts_at: new Date(now.getTime() - 60_000),
    ends_at: new Date(now.getTime() + 60_000),
    image_url: `/api/campaign-media/${params[1]}/${params[0]}/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.png`,
    account_status: "ACTIVE",
    order_status: "PAID",
  }];
  const storage = {
    download: async (args) => { downloaded = args; return { buffer: Buffer.from("image"), mimeType: "image/png" }; },
  };
  const service = createCampaignModeration({ db, accounts, mediaStorage: storage });
  const media = await service.getMedia(null, "user-123", "cp_123", "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.png");
  assert.equal(media.is_public, true);
  assert.equal(media.mimeType, "image/png");
  assert.equal(downloaded.ownerId, "user-123");
  assert.equal(downloaded.campaignId, "cp_123");
});
