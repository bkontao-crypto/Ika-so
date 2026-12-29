import assert from "node:assert/strict";
import test from "node:test";
import { readPublicImage, storeDataUrl } from "../server/lib/file-storage.js";

const PNG = "data:image/png;base64,iVBORw0KGgo=";

test("storeDataUrl écrit les nouveaux médias dans Supabase et ne conserve pas le BYTEA", async () => {
  const statements = [];
  const uploaded = [];
  const storage = {
    upload: async (input) => {
      uploaded.push(input);
      return { bucket: input.bucket, objectKey: "discover/pub_test/photo.png", mimeType: input.mimeType, fileSize: input.buffer.length };
    },
    remove: async () => true,
  };
  const db = { query: async (sql, params) => { statements.push({ sql, params }); return []; } };

  const file = await storeDataUrl(db, PNG, {
    imagesOnly: true,
    fileStorage: storage,
    bucket: "public-media",
    folder: "discover/pub_test",
  });

  assert.equal(uploaded.length, 1);
  assert.equal(uploaded[0].bucket, "public-media");
  assert.equal(uploaded[0].mimeType, "image/png");
  assert.match(statements[0].sql, /insert into stored_files/);
  assert.match(statements[0].params[1], /^supabase:public-media\//);
  assert.equal(statements[0].params[3], 8);
  assert.equal(statements[0].params[4].length, 0);
  assert.equal(file.fileSize, 8);
});

test("readPublicImage télécharge un objet Supabase après contrôle SQL des droits", async () => {
  const buffer = Buffer.from("image-content");
  let downloads = 0;
  let sqlSeen = "";
  const db = { query: async (sql) => {
    sqlSeen = sql;
    return [{ mime_type: "image/png", storage_key: "supabase:public-media/discover/pub_test/photo.png", content: null, is_public: true }];
  } };
  const storage = {
    download: async ({ bucket, objectKey }) => {
      downloads += 1;
      assert.equal(bucket, "public-media");
      assert.equal(objectKey, "discover/pub_test/photo.png");
      return { buffer, mimeType: "image/png" };
    },
  };

  const file = await readPublicImage(db, "123e4567-e89b-42d3-a456-426614174000", null, { fileStorage: storage });
  assert.equal(downloads, 1);
  assert.deepEqual(file.content, buffer);
  assert.match(sqlSeen, /from stored_files f/);
  assert.match(sqlSeen, /ika_publication_photos/);
  assert.match(sqlSeen, /pb.status = 'PUBLISHED'/);
});

test("readPublicImage en mode metaOnly ne télécharge pas l'objet", async () => {
  let downloads = 0;
  const db = { query: async () => [{
    mime_type: "image/png",
    storage_key: "supabase:public-media/discover/pub_test/photo.png",
    content: null,
    is_public: true,
  }] };
  const storage = { download: async () => { downloads += 1; throw new Error("ne doit pas être appelé"); } };

  const file = await readPublicImage(db, "123e4567-e89b-42d3-a456-426614174000", null, { metaOnly: true, fileStorage: storage });
  assert.equal(file.content, null);
  assert.equal(file.is_public, true);
  assert.equal(downloads, 0);
});

test("les anciens fichiers BYTEA restent lisibles sans Supabase Storage", async () => {
  const legacy = Buffer.from("legacy-image");
  const db = { query: async () => [{
    mime_type: "image/png",
    storage_key: "legacy-file-id",
    content: legacy,
    is_public: true,
  }] };

  const file = await readPublicImage(db, "123e4567-e89b-42d3-a456-426614174000");
  assert.deepEqual(file.content, legacy);
});
