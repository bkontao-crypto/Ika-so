import assert from "node:assert/strict";
import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { backupStorage, restoreStorage } from "../server/lib/storage-backup.js";

test("sauvegarde puis restauration des seuls objets manquants", async (t) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "ika-backup-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const objects = new Map([["private-documents/a/1.pdf", Buffer.from("un")], ["public-media/b/2.png", Buffer.from("deux")]]);
  const db = { query: async (sql) => sql.includes("ika_campaigns") ? [] : [...objects.keys()].map((k) => ({ storage_key: `supabase:${k}`, mime_type: "application/pdf" })) };
  let down = null;
  const storage = { download: async ({ bucket, objectKey }) => {
    if (down) throw down;
    const buffer = objects.get(`${bucket}/${objectKey}`);
    if (!buffer) throw Object.assign(new Error("absent"), { status: 404 });
    return { buffer };
  } };
  assert.equal((await backupStorage(db, storage, directory)).saved, 2);
  objects.delete("public-media/b/2.png");
  const sent = [];
  const put = async (file) => sent.push(file.objectKey);
  assert.deepEqual(await restoreStorage(storage, directory, { put }), { checked: 2, present: 1, missing: 1, restored: 0, failed: [] });
  assert.equal(sent.length, 0, "la simulation n'envoie rien");
  assert.equal((await restoreStorage(storage, directory, { put, apply: true })).restored, 1);
  assert.deepEqual(sent, ["b/2.png"]);

  down = Object.assign(new Error("panne"), { status: 500 });
  const outage = await restoreStorage(storage, directory, { put, apply: true });
  assert.equal(outage.failed.length, 2, "une panne ne vaut pas absence");
  assert.equal(sent.length, 1);

  down = null;
  for (const file of (await readdir(directory)).filter((f) => f.endsWith(".bin"))) await writeFile(path.join(directory, file), "altéré");
  assert.equal((await restoreStorage(storage, directory, { put, apply: true })).failed.length, 2);
});
