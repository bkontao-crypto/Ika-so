import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createSupabaseStorage, supabaseStorageFromEnv } from "../server/lib/supabase-storage.js";
import { readPublicImage, storeDataUrl } from "../server/lib/file-storage.js";

const URL = "https://ika-test.supabase.co";
const KEY = "service-role-secret-for-test-only";
const ENV = { SUPABASE_URL: URL, SUPABASE_SERVICE_ROLE_KEY: KEY, SUPABASE_STORAGE_BUCKET: "ika-so-media" };
const FILE_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l2sAAAAASUVORK5CYII=";

function response(status, body = new Uint8Array()) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async text() { return typeof body === "string" ? body : ""; },
    async arrayBuffer() { return Uint8Array.from(body).buffer; },
  };
}

test("Supabase Storage envoie un objet privé avec la clé uniquement côté serveur", async () => {
  const calls = [];
  const storage = createSupabaseStorage({
    url: URL, serviceRoleKey: KEY, bucket: "ika-so-media",
    fetchImpl: async (url, options) => { calls.push({ url, options }); return response(200, "{}"); },
  });
  const result = await storage.upload("campaigns/media-1", Buffer.from("image"), "image/png");
  assert.deepEqual(result, { bucket: "ika-so-media", path: "campaigns/media-1" });
  assert.equal(calls[0].options.method, "POST");
  assert.equal(calls[0].options.headers.apikey, KEY);
  assert.equal(calls[0].options.headers.Authorization, `Bearer ${KEY}`);
  assert.equal(calls[0].options.headers["x-upsert"], "false");
  assert.match(calls[0].url, /\/storage\/v1\/object\/ika-so-media\/campaigns\/media-1$/);
});

test("Supabase Storage refuse les chemins ambigus et signale les erreurs réseau", async () => {
  const storage = createSupabaseStorage({
    url: URL, serviceRoleKey: KEY,
    fetchImpl: async () => response(403, "bucket forbidden"),
  });
  await assert.rejects(storage.upload("../escape", Buffer.from("x"), "image/png"), /Chemin Supabase Storage invalide/);
  await assert.rejects(storage.upload("campaigns/x", Buffer.from("x"), "image/png"), /403/);
});

test("Supabase Storage lit les objets privés et distingue un objet absent", async () => {
  const calls = [];
  const storage = createSupabaseStorage({
    url: URL, serviceRoleKey: KEY,
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return url.endsWith("/missing") ? response(404) : response(200, Buffer.from("binary"));
    },
  });
  assert.deepEqual(await storage.download("ika-so-media", "campaigns/ok"), Buffer.from("binary"));
  assert.equal(await storage.download("ika-so-media", "campaigns/missing"), null);
  assert.equal(calls[0].options.headers.Authorization, `Bearer ${KEY}`);
  assert.equal(await storage.remove("another-bucket", "campaigns/ok"), false);
});

test("la configuration Supabase absente conserve le stockage PostgreSQL historique", () => {
  assert.equal(supabaseStorageFromEnv({}), null);
  assert.throws(() => supabaseStorageFromEnv({ SUPABASE_URL: URL }), /doivent être configurées ensemble/);
});

test("les nouveaux visuels de campagne utilisent Supabase si configuré", async () => {
  const calls = [];
  const db = { async query(sql, params) { calls.push({ sql, params }); return []; } };
  const fetchImpl = async (url, options) => { calls.push({ url, options }); return response(200, "{}"); };
  const stored = await storeDataUrl(db, PNG, { imagesOnly: true, storage: "auto", env: ENV, fetchImpl });
  assert.equal(stored.storageProvider, "supabase");
  assert.match(calls[1].sql, /storage_provider, storage_bucket, storage_path/);
  assert.equal(calls[1].params[4], "ika-so-media");
  assert.equal(calls[1].params[5], `campaigns/${stored.id}`);
});

test("si l'enregistrement SQL échoue, l'objet Supabase nouvellement téléversé est supprimé", async () => {
  const calls = [];
  const db = { async query() { throw new Error("database unavailable"); } };
  const fetchImpl = async (url, options) => { calls.push({ url, options }); return response(200, "{}"); };
  await assert.rejects(storeDataUrl(db, PNG, { imagesOnly: true, storage: "auto", env: ENV, fetchImpl }), /database unavailable/);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].options.method, "POST");
  assert.equal(calls[1].options.method, "DELETE");
});

test("la lecture média conserve les permissions SQL puis récupère l'objet Supabase", async () => {
  const db = { async query() { return [{
    mime_type: "image/png", storage_provider: "supabase", storage_bucket: "ika-so-media",
    storage_path: "campaigns/example", content: null, is_public: true,
  }]; } };
  const image = await readPublicImage(db, FILE_ID, null, {
    env: ENV,
    fetchImpl: async () => response(200, Buffer.from("campaign-image")),
  });
  assert.equal(image.is_public, true);
  assert.deepEqual(image.content, Buffer.from("campaign-image"));
});

test("la réponse 304 ne télécharge pas le binaire Supabase", async () => {
  let downloads = 0;
  const db = { async query() { return [{
    mime_type: "image/png", storage_provider: "supabase", storage_bucket: "ika-so-media",
    storage_path: "campaigns/example", content: null, is_public: true,
  }]; } };
  const image = await readPublicImage(db, FILE_ID, null, {
    metaOnly: true, env: ENV,
    fetchImpl: async () => { downloads += 1; return response(200, Buffer.from("x")); },
  });
  assert.equal(image.content, null);
  assert.equal(downloads, 0);
});

test("la migration 151 conserve les anciens BYTEA et protège son rollback", async () => {
  const migration = await readFile(new URL("../migrations/151_campaign_media_object_storage.sql", import.meta.url), "utf8");
  const rollback = await readFile(new URL("../scripts/rollback/151_campaign_media_object_storage_down.sql", import.meta.url), "utf8");
  assert.match(migration, /add column if not exists storage_provider text not null default 'postgres'/);
  assert.match(migration, /alter column content drop not null/);
  assert.match(migration, /storage_provider = 'postgres' and content is not null/);
  assert.match(migration, /storage_provider = 'supabase' and content is null/);
  assert.doesNotMatch(migration, /delete from stored_files|truncate table stored_files|drop table stored_files/i);
  assert.match(rollback, /if exists \(select 1 from stored_files where storage_provider = 'supabase'\)/);
  assert.match(rollback, /raise exception 'Rollback 151 refusé/);
});

test("Supabase Storage n'accepte pas une origine non HTTPS distante", () => {
  assert.throws(() => createSupabaseStorage({
    url: "http://storage.example.com", serviceRoleKey: KEY,
  }), /origine HTTPS valide/);
  assert.throws(() => createSupabaseStorage({
    url: URL, serviceRoleKey: KEY, bucket: "bad bucket",
  }), /Nom de bucket Supabase invalide/);
});
