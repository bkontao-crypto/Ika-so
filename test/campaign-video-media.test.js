import test from "node:test";
import assert from "node:assert/strict";
import { createCampaignModeration } from "../server/services/campaign-moderation.js";

const accounts = {
  ensureProfile: async () => ({ account_status: "ACTIVE", staff_role: "USER", phone_verified_at: new Date() }),
  requirePermission: async () => ({ staff_role: "MODERATOR" }),
};
const campaign = { id: "cp_video", status: "DRAFT", image_url: "/api/media/poster", case_id: "case-video", moderation_status: "SUBMITTED" };
const VIDEO = Buffer.from([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d]);

function makeDb({ campaignRow = campaign, eventRow = { id: "event-video" } } = {}) {
  const calls = [];
  const query = async (sql, params = []) => {
    calls.push({ sql, params });
    if (/select c\.id, c\.status,/.test(sql) && /m\.id as case_id/.test(sql)) return campaignRow ? [campaignRow] : [];
    if (/update ika_campaign_moderation_events/.test(sql)) return eventRow ? [eventRow] : [];
    return [];
  };
  return { calls, query, transaction: async (fn) => fn({ query }) };
}

test("la vidéo est téléversée dans le bucket privé et ajoutée au dossier de modération", async () => {
  const db = makeDb();
  const uploads = [];
  const storage = {
    upload: async (args) => {
      uploads.push(args);
      return { objectKey: `campaigns/${args.ownerId}/${args.campaignId}/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.mp4`, mimeType: args.mimeType, fileSize: args.buffer.length };
    },
    remove: async () => true,
  };
  const service = createCampaignModeration({ db, accounts, mediaStorage: storage });
  const result = await service.attachVideo("user-123", "cp_video", { buffer: VIDEO, mimeType: "video/mp4" });
  assert.equal(uploads.length, 1);
  assert.equal(uploads[0].ownerId, "user-123");
  assert.equal(uploads[0].campaignId, "cp_video");
  assert.equal(result.mediaUrl, "/api/campaign-media/user-123/cp_video/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.mp4");
  const saved = db.calls.find(({ sql }) => /update ika_campaign_moderation_events/.test(sql));
  assert.ok(saved);
  assert.equal(saved.params[0], "case-video");
  assert.equal(saved.params[1], result.mediaUrl);
});

test("la vidéo est refusée si la campagne n'appartient pas à l'annonceur", async () => {
  const db = makeDb({ campaignRow: null });
  let uploaded = false;
  const storage = { upload: async () => { uploaded = true; }, remove: async () => true };
  const service = createCampaignModeration({ db, accounts, mediaStorage: storage });
  await assert.rejects(service.attachVideo("other-user", "cp_video", { buffer: VIDEO, mimeType: "video/mp4" }), /Campagne introuvable/);
  assert.equal(uploaded, false);
});

test("les formats non vidéo et les fichiers trop volumineux sont refusés", async () => {
  const service = createCampaignModeration({ db: makeDb(), accounts, mediaStorage: { upload: async () => ({}), remove: async () => true } });
  await assert.rejects(service.attachVideo("user-123", "cp_video", { buffer: VIDEO, mimeType: "image/png" }), /Formats vidéo acceptés/);
  await assert.rejects(service.attachVideo("user-123", "cp_video", { buffer: Buffer.alloc(50 * 1024 * 1024 + 1), mimeType: "video/mp4" }), /50 Mo maximum/);
});

test("la lecture publique d'une vidéo exige une campagne active, payée et dans sa période", async () => {
  const now = new Date();
  const mediaUrl = "/api/campaign-media/user-123/cp_video/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.mp4";
  const db = makeDb();
  db.query = async () => [{
    created_by: "user-123", status: "ACTIVE",
    starts_at: new Date(now.getTime() - 60_000), ends_at: new Date(now.getTime() + 60_000),
    image_url: "/api/campaign-media/user-123/cp_video/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb.png",
    creative_assets: [mediaUrl], account_status: "ACTIVE", order_status: "PAID",
  }];
  let downloaded = null;
  const storage = { download: async (args) => { downloaded = args; return { buffer: VIDEO, mimeType: "video/mp4" }; } };
  const service = createCampaignModeration({ db, accounts, mediaStorage: storage });
  const media = await service.getMedia(null, "user-123", "cp_video", "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.mp4");
  assert.equal(media.is_public, true);
  assert.equal(media.mimeType, "video/mp4");
  assert.equal(downloaded.campaignId, "cp_video");
});

test("une campagne vidéo ne peut pas être créée avant la configuration du stockage privé", async () => {
  let transactionCalled = false;
  const db = { query: async () => [], transaction: async () => { transactionCalled = true; } };
  const service = createCampaignModeration({ db, accounts });
  await assert.rejects(
    service.submit("user-123", { format: "VIDEO", videoRequired: true, imageUrl: "/api/media/poster" }),
    /stockage vidéo privé n'est pas encore configuré/,
  );
  assert.equal(transactionCalled, false);
});

test("le format vidéo exige un fichier vidéo explicitement déclaré", async () => {
  const db = makeDb();
  const service = createCampaignModeration({ db, accounts });
  await assert.rejects(
    service.submit("user-123", { format: "VIDEO", videoRequired: false }),
    /Sélectionnez une vidéo/,
  );
  assert.equal(db.calls.length, 0);
});

test("la modération refuse de démarrer tant que la vidéo et son poster ne sont pas tous deux présents", async () => {
  const db = {
    transaction: async (fn) => fn({
      query: async (sql) => {
        if (/select \* from ika_campaign_moderation_cases/.test(sql)) {
          return [{ id: "case-video", campaign_id: "cp_video", status: "SUBMITTED" }];
        }
        if (/select c\.image_url, e\.details/.test(sql)) {
          return [{ image_url: "/api/media/poster", details: { format: "VIDEO", creativeAssets: [] } }];
        }
        return [];
      },
    }),
  };
  const service = createCampaignModeration({ db, accounts });
  await assert.rejects(service.startReview("staff-1", "case-video"), /doit contenir son fichier vidéo et son image poster/);
});
