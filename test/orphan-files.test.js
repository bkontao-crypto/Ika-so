import test from "node:test";
import assert from "node:assert/strict";
import { deleteOrphans, findOrphans, parseCleanupArgs } from "../server/lib/orphan-files.js";

const UUID = "11111111-1111-4111-8111-111111111111";

function makeDb(candidates = [], { deleted = candidates } = {}) {
  const calls = [];
  const tx = {
    query: async (sql, params = []) => {
      calls.push({ sql, params });
      if (/select f\.id::text as id/.test(sql) && /from stored_files f/.test(sql) && !/delete from stored_files f/i.test(sql)) return candidates;
      if (/select count\(\*\)::bigint as n/.test(sql)) return [{ n: "1", bytes: "8" }];
      if (/delete from stored_files f/.test(sql)) {
        const row = deleted.find((item) => item.id === params[0]);
        return row ? [row] : [];
      }
      return [];
    },
  };
  return { calls, query: tx.query, transaction: async (fn) => fn(tx) };
}

test("la simulation ne modifie rien et expose seulement le type de stockage", async () => {
  const db = makeDb([{ id: UUID, mime_type: "image/png", file_size: 8, storage_type: "supabase", created_at: new Date() }]);
  const result = await findOrphans(db, { minAgeHours: 72, limit: 50 });
  assert.equal(result.candidates.length, 1);
  assert.equal(result.candidates[0].storage_type, "supabase");
  assert.ok(db.calls.every((call) => !/delete|update|insert/i.test(call.sql)));
  assert.match(db.calls[0].sql, /ika_campaigns/);
  assert.match(db.calls[0].sql, /ika_campaign_moderation_events/);
  assert.match(db.calls[0].sql, /ika_settings/);
  assert.match(db.calls[0].sql, /ika_homepage_settings/);
});

test("la suppression retire l'objet Supabase avant de supprimer sa référence SQL", async () => {
  const row = { id: UUID, storage_key: "supabase:public-media/listings/l1/photo.png", file_size: 8 };
  const db = makeDb([row]);
  const removed = [];
  const storage = { remove: async (input) => { removed.push(input); return true; } };
  const result = await deleteOrphans(db, { fileStorage: storage });
  assert.deepEqual(removed, [{ bucket: "public-media", objectKey: "listings/l1/photo.png" }]);
  assert.equal(result.deletedCount, 1);
  assert.equal(result.pendingCount, 0);
  const deleteIndex = db.calls.findIndex((call) => /delete from stored_files f/.test(call.sql));
  assert.ok(deleteIndex > -1);
  assert.match(db.calls[deleteIndex].sql, /ika_campaigns/);
  assert.ok(db.calls.findIndex((call) => /delete from stored_files f/.test(call.sql)) > -1);
});

test("si Supabase est indisponible, la ligne SQL est conservée et signalée", async () => {
  const row = { id: UUID, storage_key: "supabase:private-documents/applications/a.pdf", file_size: 8 };
  const db = makeDb([row]);
  const result = await deleteOrphans(db, { fileStorage: { remove: async () => { throw new Error("offline"); } } });
  assert.equal(result.deletedCount, 0);
  assert.equal(result.pendingCount, 1);
  assert.ok(!db.calls.some((call) => /delete from stored_files f/.test(call.sql)));
});

test("sans adaptateur Supabase, un objet externe n'est jamais effacé de sa référence SQL", async () => {
  const row = { id: UUID, storage_key: "supabase:public-media/profiles/u/avatar.png", file_size: 8 };
  const db = makeDb([row]);
  const result = await deleteOrphans(db);
  assert.equal(result.pendingCount, 1);
  assert.ok(!db.calls.some((call) => /delete from stored_files f/.test(call.sql)));
});

test("les fichiers BYTEA historiques sont supprimés sans appel Supabase", async () => {
  const row = { id: UUID, storage_key: UUID, file_size: 8 };
  const db = makeDb([row]);
  const storage = { remove: async () => { throw new Error("ne doit pas être appelé"); } };
  const result = await deleteOrphans(db, { fileStorage: storage });
  assert.equal(result.deletedCount, 1);
  assert.equal(result.pendingCount, 0);
});

test("les arguments de suppression exigent la confirmation explicite", () => {
  assert.equal(parseCleanupArgs([]).apply, false);
  assert.throws(() => parseCleanupArgs(["--apply"]), /SUPPRIMER/);
  assert.equal(parseCleanupArgs(["--apply", "--confirm=SUPPRIMER"]).apply, true);
});
