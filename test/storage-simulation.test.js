import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { listBucketObjects, simulateTransfer } from "../server/lib/storage-simulation.js";
import { createDb } from "../server/db.js";
import { migrate } from "../server/migrate.js";

const url = process.env.DATABASE_URL_TEST;
const PDF = Buffer.from("%PDF-1.4 test");

test("simulation sur PostgreSQL : classe les fichiers sans rien modifier", { skip: url ? false : "DATABASE_URL_TEST absent" }, async () => {
  const name = `ika_test_sim_${process.pid}_${Date.now()}`;
  const admin = createDb(url);
  await admin.query(`create database ${name}`);
  const target = new URL(url);
  target.pathname = `/${name}`;
  const db = createDb(target.href);
  try {
    await migrate(db, () => {});
    const add = async (content, size = content.length) => {
      const id = randomUUID();
      await db.query("insert into stored_files (id, storage_key, mime_type, file_size, content) values ($1, $4, 'application/pdf', $2, $3)", [id, size, content, id]);
      return id;
    };
    const orphan = await add(PDF);
    const broken = await add(Buffer.from("pas un pdf"));
    const used = await add(PDF);
    await db.query("insert into ika_settings (key, value) values ('platform_logo', $1) on conflict (key) do update set value = excluded.value", [`/api/media/${used}`]);
    const before = await db.query("select id, storage_key, content from stored_files order by id");

    const report = await simulateTransfer(db);
    const status = Object.fromEntries(report.files.map((f) => [f.id, f.status]));
    assert.deepEqual(report.missingTables, []);
    assert.equal(status[orphan], "SANS RÉFÉRENCE");
    assert.equal(status[broken], "BLOQUÉ");
    assert.equal(status[used], "PRÊT");
    assert.equal(report.files.find((f) => f.id === used).objectKey, `legacy/${used}.pdf`);
    assert.deepEqual(await db.query("select id, storage_key, content from stored_files order by id"), before);
  } finally {
    await db.close();
    await admin.query(`drop database ${name}`);
    await admin.close();
  }
});

test("inventaire : parcourt les dossiers des buckets en lecture seule", async () => {
  const calls = [];
  const fetchImpl = async (target, init) => {
    calls.push(target);
    const { prefix } = JSON.parse(init.body);
    return { ok: true, json: async () => (prefix ? [{ id: "1", name: "a.pdf", metadata: { size: 3 } }] : [{ id: null, name: "dossier" }]) };
  };
  const objects = await listBucketObjects({ supabaseUrl: "https://x.supabase.co", serviceRoleKey: "k", buckets: ["public-media"], fetchImpl });
  assert.deepEqual(objects.map((o) => o.key), ["dossier/a.pdf"]);
  assert.ok(calls.every((c) => c.includes("/object/list/")));
});
