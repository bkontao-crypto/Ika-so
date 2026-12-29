// Migration 143 : pièce jointe réservée aux participants, contenu vérifié, fichier non effacé comme orphelin.
import test from "node:test";
import assert from "node:assert/strict";
import { pgSetup, skip } from "./helpers/pg-app.js";
import { createEngagement } from "../server/services/engagement.js";
import { findOrphans } from "../server/lib/orphan-files.js";

const png = "data:image/png;base64," + Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0]).toString("base64");

test("pièces jointes : envoi, lecture, refus", { skip }, async (t) => {
  const { db } = await pgSetup(t, { startServer: false });
  for (const u of ["a", "b", "c"]) await db.query("insert into ika_users (id, email, name, password_hash) values ($1, $2, $1, 'x')", [u, `${u}@test.invalid`]);
  await db.query("insert into ika_publications (id, user_id, content) values ('p1', 'a', 'Bien à vendre')").catch(async () => {
    await db.query("insert into ika_publications (id, user_id, content, kind) values ('p1', 'a', 'Bien à vendre', 'PROPERTY')");
  });
  await db.query("insert into ika_threads (id, publication_id, owner_id, visitor_id) values ('t1', 'p1', 'a', 'b')");
  const accounts = { ensureProfile: async () => ({}), assertCanPublish() {} };
  const svc = createEngagement({ db, notify: async () => {} }, accounts);

  await assert.rejects(svc.reply("b", "t1", "", { name: "x.png", dataUrl: "data:image/png;base64,aGVsbG8=" }), /ne correspond pas/);
  await assert.rejects(svc.reply("b", "t1", "", { name: "x.html", dataUrl: "data:text/html;base64,aGVsbG8=" }), /Format refusé/);
  await svc.reply("b", "t1", "", { name: "../plan.png", dataUrl: png });

  const [m] = (await svc.thread("a", "t1")).messages;
  assert.equal(m.attachment.mime, "image/png");
  assert.ok(!m.attachment.name.includes("/"));
  const file = await svc.attachment("a", "t1", m.id);
  assert.equal(file.content.length, 9);
  await assert.rejects(svc.attachment("c", "t1", m.id), (e) => e.status === 404);
  await db.query("update stored_files set created_at = now() - interval '30 days'");
  assert.equal((await findOrphans(db)).totalCount, 0);
});

test("pièces jointes : téléchargement HTTP réservé aux participants", { skip }, async (t) => {
  const { db, register, client } = await pgSetup(t, {});
  const a = await register(); const b = await register(); const c = await register();
  await db.query("insert into ika_publications (id, user_id, content) values ('p1', $1, 'Bien')", [a.id]);
  await db.query("insert into ika_threads (id, publication_id, owner_id, visitor_id) values ('t1', 'p1', $1, $2)", [a.id, b.id]);
  await db.query("insert into ika_messages (id, thread_id, sender_id, body) values ('m1', 't1', $1, 'plan')", [b.id]);
  await db.query("insert into stored_files (id, storage_key, mime_type, file_size, content) values ('11111111-1111-4111-8111-111111111111', 'k1', 'application/pdf', 5, $1)", [Buffer.from("%PDF-")]);
  await db.query("insert into ika_message_attachments (message_id, file_id, file_name) values ('m1', '11111111-1111-4111-8111-111111111111', 'plan.pdf')");
  const path = "/api/me/threads/t1/attachments/m1";
  const ok = await a.call(path);
  assert.equal(ok.status, 200);
  assert.equal(ok.body, "%PDF-");
  assert.equal((await c.call(path)).status, 404);
  assert.equal((await client()(path)).status, 401);
});


test("pièces jointes : Supabase privé, contenu téléchargé après contrôle des participants", { skip }, async (t) => {
  const { db } = await pgSetup(t, { startServer: false });
  for (const u of ["a", "b", "c"]) await db.query("insert into ika_users (id, email, name, password_hash) values ($1, $2, $1, 'x')", [u, `${u}@test.invalid`]);
  await db.query("insert into ika_publications (id, user_id, content) values ('p2', 'a', 'Bien à vendre')");
  await db.query("insert into ika_threads (id, publication_id, owner_id, visitor_id) values ('t2', 'p2', 'a', 'b')");
  const bytes = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0]);
  let uploaded = null;
  const fileStorage = {
    upload: async (input) => {
      uploaded = input;
      return { bucket: input.bucket, objectKey: "threads/t2/attachment.png", mimeType: input.mimeType, fileSize: input.buffer.length };
    },
    download: async ({ bucket, objectKey }) => {
      assert.equal(bucket, "message-attachments");
      assert.equal(objectKey, "threads/t2/attachment.png");
      return { buffer: bytes, mimeType: "image/png" };
    },
    remove: async () => true,
  };
  const accounts = { ensureProfile: async () => ({}), assertCanPublish() {} };
  const svc = createEngagement({ db, notify: async () => {}, fileStorage }, accounts);
  await svc.reply("b", "t2", "", { name: "preuve.png", dataUrl: "data:image/png;base64," + bytes.toString("base64") });
  assert.equal(uploaded.bucket, "message-attachments");
  const [message] = (await svc.thread("a", "t2")).messages;
  const row = (await db.query("select f.storage_key, f.content, f.file_size from ika_message_attachments a join stored_files f on f.id = a.file_id where a.message_id = $1", [message.id]))[0];
  assert.equal(row.storage_key, "supabase:message-attachments/threads/t2/attachment.png");
  assert.equal(row.content.length, 0);
  assert.equal(row.file_size, bytes.length);
  assert.deepEqual((await svc.attachment("a", "t2", message.id)).content, bytes);
  await assert.rejects(svc.attachment("c", "t2", message.id), (error) => error.status === 404);
});
