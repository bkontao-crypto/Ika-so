import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { createDb } from "../server/db.js";
import { migrate } from "../server/migrate.js";
import { purgeStorageDeletions } from "../server/lib/storage-purge.js";
import { rollbackTransfer, transferFiles } from "../server/lib/storage-transfer.js";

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

    await db.query(await readFile(new URL("../scripts/rollback/152_stockage_vocaux_et_purge_down.sql", import.meta.url), "utf8"));
    await migrate(db, () => {}); // la migration se rejoue après son retour arrière
    assert.deepEqual(await db.query("select storage_key from ika_storage_deletions"), []);
  } finally {
    await db.close();
    await admin.query(`drop database ${name}`);
    await admin.close();
  }
});
