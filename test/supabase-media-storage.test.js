import test from "node:test";
import assert from "node:assert/strict";
import { createSupabaseMediaStorage } from "../server/lib/supabase-media-storage.js";

const OWNER = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const CAMPAIGN = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const PNG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0]);

function setup(response = new Response(null, { status: 200 })) {
  const calls = [];
  const storage = createSupabaseMediaStorage({
    supabaseUrl: "https://project.supabase.co",
    serviceRoleKey: "server-only-test-secret",
    fetchImpl: async (url, init) => {
      calls.push({ url, init });
      return response;
    },
  });
  return { storage, calls };
}

test("uploads a validated image to a private owner/campaign object key", async () => {
  const { storage, calls } = setup();
  const file = await storage.upload({ ownerId: OWNER, campaignId: CAMPAIGN, buffer: PNG, mimeType: "image/png" });
  assert.match(file.objectKey, new RegExp(`^campaigns/${OWNER}/${CAMPAIGN}/[0-9a-f-]{36}\\.png$`));
  assert.equal(file.fileSize, PNG.length);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].init.method, "POST");
  assert.equal(calls[0].init.headers.Authorization, "Bearer server-only-test-secret");
  assert.equal(calls[0].init.headers["x-upsert"], "false");
  assert.equal(calls[0].url.includes("campaign-media"), true);
});

test("rejects MIME spoofing, invalid owner IDs and oversized files before network access", async () => {
  const { storage, calls } = setup();
  await assert.rejects(storage.upload({ ownerId: OWNER, campaignId: CAMPAIGN, buffer: PNG, mimeType: "video/mp4" }), /Format refusé/);
  await assert.rejects(storage.upload({ ownerId: "../not-an-id", campaignId: CAMPAIGN, buffer: PNG, mimeType: "image/png" }), /Identifiant/);
  const limited = createSupabaseMediaStorage({
    supabaseUrl: "https://project.supabase.co",
    serviceRoleKey: "secret",
    maxBytes: 4,
    fetchImpl: async () => { throw new Error("Le réseau ne doit pas être appelé"); },
  });
  await assert.rejects(limited.upload({ ownerId: OWNER, campaignId: CAMPAIGN, buffer: PNG, mimeType: "image/png" }), /limite autorisée/);
  assert.equal(calls.length, 0);
});

test("download and delete are restricted to the owning advertiser", async () => {
  const payload = Buffer.from("media-bytes");
  const { storage, calls } = setup(new Response(payload, { status: 200, headers: { "content-type": "video/mp4" } }));
  const key = `campaigns/${OWNER}/${CAMPAIGN}/cccccccc-cccc-4ccc-8ccc-cccccccccccc.mp4`;
  const result = await storage.download({ ownerId: OWNER, objectKey: key });
  assert.deepEqual(result.buffer, payload);
  assert.equal(result.mimeType, "video/mp4");
  await storage.remove({ ownerId: OWNER, objectKey: key });
  assert.equal(calls[0].init.method, "GET");
  assert.equal(calls[1].init.method, "DELETE");
  assert.deepEqual(JSON.parse(calls[1].init.body), { prefixes: [key] });
  await assert.rejects(storage.download({ ownerId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd", objectKey: key }), /n'appartient pas/);
  await assert.rejects(storage.remove({ ownerId: OWNER, objectKey: `campaigns/${OWNER}/../secret.mp4` }), /invalide/);
  assert.equal(calls.length, 2);
});

test("accepts IKA SÔ internal text IDs while binding every operation to one campaign", async () => {
  const { storage, calls } = setup();
  const uploaded = await storage.upload({ ownerId: "user-123", campaignId: "cp_aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", buffer: PNG, mimeType: "image/png" });
  assert.match(uploaded.objectKey, /^campaigns\/user-123\/cp_aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa\/[0-9a-f-]{36}\.png$/);
  await storage.download({ ownerId: "user-123", campaignId: "cp_aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", objectKey: uploaded.objectKey });
  await storage.remove({ ownerId: "user-123", campaignId: "cp_aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", objectKey: uploaded.objectKey });
  await assert.rejects(
    storage.download({ ownerId: "user-123", campaignId: "cp_other", objectKey: uploaded.objectKey }),
    /n'appartient pas/,
  );
  assert.equal(calls.length, 3);
});

test("fails closed when Supabase Storage is not configured or provider rejects a request", async () => {
  assert.throws(() => createSupabaseMediaStorage({ supabaseUrl: "", serviceRoleKey: "" }), /non configuré/);
  const { storage } = setup(new Response(null, { status: 403 }));
  await assert.rejects(
    storage.upload({ ownerId: OWNER, campaignId: CAMPAIGN, buffer: PNG, mimeType: "image/png" }),
    (error) => error.status === 403 && /HTTP 403/.test(error.message),
  );
});

test("uploads valid MP4 and WebM signatures with canonical private object extensions", async () => {
  const { storage, calls } = setup();
  const mp4 = Buffer.from([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d]);
  const webm = Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x93, 0x42, 0x82, 0x88]);
  const mp4Result = await storage.upload({ ownerId: OWNER, campaignId: CAMPAIGN, buffer: mp4, mimeType: "video/mp4" });
  const webmResult = await storage.upload({ ownerId: OWNER, campaignId: CAMPAIGN, buffer: webm, mimeType: "video/webm" });
  assert.match(mp4Result.objectKey, /\\.mp4$/);
  assert.match(webmResult.objectKey, /\\.webm$/);
  assert.equal(mp4Result.mimeType, "video/mp4");
  assert.equal(webmResult.mimeType, "video/webm");
  assert.equal(calls.length, 2);
});
