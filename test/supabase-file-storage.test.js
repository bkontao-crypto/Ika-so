import test from "node:test";
import assert from "node:assert/strict";
import { createSupabaseFileStorage, SUPABASE_FILE_BUCKETS } from "../server/lib/supabase-file-storage.js";

const png = Buffer.from([137,80,78,71,13,10,26,10,0]);

test("upload validates bytes and writes to the selected private bucket", async () => {
  const calls = [];
  const storage = createSupabaseFileStorage({
    supabaseUrl: "https://example.supabase.co",
    serviceRoleKey: "server-secret",
    fetchImpl: async (url, init) => {
      calls.push({ url, init });
      return new Response("", { status: 200, headers: { "content-type": "image/png" } });
    },
  });
  const saved = await storage.upload({ bucket: SUPABASE_FILE_BUCKETS.privateDocuments, folder: "users/user_1/proofs", buffer: png, mimeType: "image/png" });
  assert.equal(saved.bucket, "private-documents");
  assert.match(saved.objectKey, /^users\/user_1\/proofs\/[0-9a-f-]+\.png$/);
  assert.equal(saved.fileSize, png.length);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].init.method, "POST");
  assert.equal(calls[0].init.headers.Authorization, "Bearer server-secret");
  assert.equal(calls[0].init.headers["x-upsert"], "false");
});

test("download returns bytes and content type", async () => {
  const storage = createSupabaseFileStorage({
    supabaseUrl: "https://example.supabase.co",
    serviceRoleKey: "server-secret",
    fetchImpl: async () => new Response(png, { status: 200, headers: { "content-type": "image/png" } }),
  });
  const file = await storage.download({ bucket: "public-media", objectKey: "profiles/user_1/avatar.png" });
  assert.deepEqual(file.buffer, png);
  assert.equal(file.mimeType, "image/png");
});

test("remove targets one object in an allow-listed bucket", async () => {
  let call;
  const storage = createSupabaseFileStorage({
    supabaseUrl: "https://example.supabase.co",
    serviceRoleKey: "server-secret",
    fetchImpl: async (url, init) => { call = { url, init }; return new Response("", { status: 200 }); },
  });
  assert.equal(await storage.remove({ bucket: "message-attachments", objectKey: "messages/msg_1/file.pdf" }), true);
  assert.equal(call.init.method, "DELETE");
  assert.deepEqual(JSON.parse(call.init.body), { prefixes: ["messages/msg_1/file.pdf"] });
});

test("rejects unsafe keys, unknown buckets, invalid MIME and invalid file signatures", async () => {
  const storage = createSupabaseFileStorage({ supabaseUrl: "https://example.supabase.co", serviceRoleKey: "server-secret", fetchImpl: async () => new Response("", { status: 200 }) });
  await assert.rejects(storage.download({ bucket: "private-documents", objectKey: "../secret.pdf" }), /Chemin/);
  await assert.rejects(storage.download({ bucket: "unlisted", objectKey: "users/u1/file.pdf" }), /Bucket/);
  await assert.rejects(storage.upload({ bucket: "private-documents", folder: "users/u1", buffer: png, mimeType: "application/pdf" }), /Format/);
  await assert.rejects(storage.upload({ bucket: "private-documents", folder: "../users", buffer: png, mimeType: "image/png" }), /Dossier/);
});

test("requires HTTPS and server credentials", () => {
  assert.throws(() => createSupabaseFileStorage({ supabaseUrl: "http://example.com", serviceRoleKey: "x" }), /HTTPS/);
  assert.throws(() => createSupabaseFileStorage({ supabaseUrl: "https://example.supabase.co", serviceRoleKey: "" }), /non configuré/);
});
