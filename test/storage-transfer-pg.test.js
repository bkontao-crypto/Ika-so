import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { createDb } from "../server/db.js";
import { migrate } from "../server/migrate.js";
import { purgeStorageDeletions, startScheduledStoragePurge } from "../server/lib/storage-purge.js";
import { CAMPAIGN_KEYS_SQL, withCampaignMedia } from "../server/lib/storage-all.js";
import { rollbackTransfer, transferFiles, transferVoices } from "../server/lib/storage-transfer.js";

const url = process.env.DATABASE_URL_TEST;
const PDF = Buffer.from("%PDF-1.4 test");

test("transfert, retour arrière et purge sur PostgreSQL", { skip: url ? false : "DATABASE_URL_TEST absent" }, async () => {
  const name = `ika_test_transfer_${process.pid}_${Date.now()}`;
  const admin = createDb(url);
  await admin.query(`create database ${name}`);
  const target = new URL(url);
  target.pathname = `/${name}`;
  const db = createDb(target.href);
  const objects = new Map();
  let corrupt = true;
  const storage = {
    upload: async ({ bucket, folder, buffer }) => { const objectKey = `${folder}/${randomUUID()}.pdf`; objects.set(`${bucket}/${objectKey}`, buffer); return { bucket, objectKey }; },
    download: async ({ bucket, objectKey }) => ({ buffer: corrupt ? Buffer.from("abime") : objects.get(`${bucket}/${objectKey}`) }),
    remove: async ({ bucket, objectKey }) => { objects.delete(`${bucket}/${objectKey}`); },
  };
  try {
    await migrate(db, () => {});
    const id = randomUUID();
    await db.query("insert into stored_files (id, storage_key, mime_type, file_size, content) values ($1, $2, 'application/pdf', $3, $4)", [id, id, PDF.length, PDF]);
    await db.query("insert into ika_settings (key, value) values ('platform_logo', $1) on conflict (key) do update set value = excluded.value", [`/api/media/${id}`]);
    const keyOf = async () => (await db.query("select storage_key from stored_files where id = $1", [id]))[0]?.storage_key;

    assert.equal((await transferFiles(db, storage)).eligible, 1);
    assert.equal(objects.size, 0, "la simulation n'envoie rien");
    assert.equal((await transferFiles(db, storage, { apply: true })).failed.length, 1);
    assert.equal(await keyOf(), id);
    assert.equal(objects.size, 0, "copie abîmée retirée");

    corrupt = false;
    const manifest = [];
    assert.equal((await transferFiles(db, storage, { apply: true, record: async (e) => manifest.push(e) })).transferred, 1);
    assert.match(await keyOf(), /^supabase:public-media\/legacy\//);
    assert.equal((await rollbackTransfer(db, manifest)).restored, 1);
    assert.equal(await keyOf(), id);
    assert.equal((await purgeStorageDeletions(db, storage, { apply: true })).removed, 1);
    assert.equal(objects.size, 0);

    await transferFiles(db, storage, { apply: true });
    await db.query("delete from stored_files where id = $1", [id]);
    assert.equal((await purgeStorageDeletions(db, storage)).queued, 1, "l'effacement en base met l'objet en file");
    assert.equal(objects.size, 1);
    await purgeStorageDeletions(db, storage, { apply: true });
    assert.equal(objects.size, 0);

    const u = randomUUID();
    await db.query("insert into ika_users (id, email, name, password_hash) values ($1, 'a@ex.ml', 'A', 'x'), ($2, 'b@ex.ml', 'B', 'x')", [u, `${u}b`]);
    await db.query("insert into ika_publications (id, user_id, content) values ('p1', $1, 'Bien')", [u]);
    await db.query("insert into ika_threads (id, publication_id, owner_id, visitor_id) values ('t1', 'p1', $1, $2)", [u, `${u}b`]);
    await db.query("insert into ika_messages (id, thread_id, sender_id, body) values ('m1', 't1', $1, 'vocal')", [u]);
    await db.query("insert into ika_message_voices (message_id, mime_type, duration_s, content) values ('m1', 'audio/webm', 3, $1)", [PDF]);
    const voiceKey = async () => (await db.query("select storage_key from ika_message_voices"))[0].storage_key;
    assert.equal((await transferVoices(db, storage)).eligible, 1);
    assert.equal(await voiceKey(), null);
    const voices = [];
    assert.equal((await transferVoices(db, storage, { apply: true, record: async (e) => voices.push(e) })).transferred, 1);
    assert.match(await voiceKey(), /^supabase:message-attachments\/voices\/legacy\//);
    assert.equal((await rollbackTransfer(db, voices)).restored, 1);
    assert.equal(await voiceKey(), null);

    assert.equal(startScheduledStoragePurge(db, { fileStorage: storage, env: {} }), null, "coupée par défaut");
    const job = startScheduledStoragePurge(db, { fileStorage: storage, env: { STORAGE_PURGE_AUTO: "true" } });
    await job.run();
    job.stop();
    assert.equal(objects.size, 0);

    const file = "11111111-1111-4111-8111-111111111111.png";
    await db.query("insert into ika_campaigns (id, kind, name, image_url, created_by) values ('c1', 'SPONSORED', 'x', $1, $2)", [`/api/campaign-media/${u}/c1/${file}`, u]);
    const key = `supabase:campaign-media/campaigns/${u}/c1/${file}`;
    assert.deepEqual((await db.query(CAMPAIGN_KEYS_SQL)).map((r) => [r.storage_key, r.mime_type]), [[key, "image/png"]]);
    await db.query("delete from ika_campaigns where id = 'c1'");
    const removed = [];
    const all = withCampaignMedia(storage, { remove: async (ref) => removed.push(ref), download: async () => ({}) });
    await purgeStorageDeletions(db, all, { apply: true });
    assert.deepEqual(removed, [{ ownerId: u, campaignId: "c1", objectKey: `campaigns/${u}/c1/${file}` }]);

    await db.query(await readFile(new URL("../scripts/rollback/152_stockage_vocaux_et_purge_down.sql", import.meta.url), "utf8"));
    await migrate(db, () => {}); // la migration se rejoue après son retour arrière
    assert.deepEqual(await db.query("select storage_key from ika_storage_deletions"), []);
  } finally {
    await db.close();
    await admin.query(`drop database ${name}`);
    await admin.close();
  }
});
