import test from "node:test";
import assert from "node:assert/strict";
import { deleteOrphans, findOrphans, parseCleanupArgs } from "../server/lib/orphan-files.js";

const UUID = "11111111-1111-4111-8111-111111111111";
const TABLES = [
  "stored_files", "ika_listings", "ika_listing_photos", "ika_proofs", "ika_transaction_proofs",
  "ika_advertiser_applications", "ika_advertiser_profiles", "ika_homepage_settings", "ika_partners",
  "ika_publication_photos", "ika_publications", "ika_star_documents", "ika_message_attachments",
  "ika_campaigns", "ika_campaign_moderation_events", "ika_settings", "ika_audit", "ika_inspection_photos",
];

function makeDb(candidates = [], { deleted = candidates, missingTables = [] } = {}) {
  const calls = [];
  const tx = {
    query: async (sql, params = []) => {
      calls.push({ sql, params });
      if (/information_schema\.tables/.test(sql)) return TABLES.filter((name) => !missingTables.includes(name)).map((table_name) => ({ table_name }));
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

test("la simulation ne modifie rien et couvre les références financières et publications", async () => {
  const db = makeDb([{ id: UUID, mime_type: "image/png", file_size: 8, storage_type: "supabase", created_at: new Date() }]);
  const result = await findOrphans(db, { minAgeHours: 72, limit: 50 });
  assert.equal(result.candidates.length, 1);
  assert.equal(result.candidates[0].storage_type, "supabase");
  assert.ok(db.calls.every((call) => !/delete|update|insert/i.test(call.sql)));
  const sql = db.calls.filter((call) => /from stored_files f/.test(call.sql)).map((call) => call.sql).join("\n");
  assert.match(sql, /ika_transaction_proofs/);
  assert.match(sql, /ika_publications/);
  assert.match(sql, /ika_campaigns/);
  assert.match(sql, /ika_campaign_moderation_events/);
  assert.match(sql, /ika_settings/);
  assert.match(sql, /ika_homepage_settings/);
});

test("la simulation échoue de façon fermée si une table de référence manque", async () => {
  const db = makeDb([], { missingTables: ["ika_message_attachments"] });
  await assert.rejects(findOrphans(db), /tables de référence absentes.*ika_message_attachments/);
  assert.equal(db.calls.filter((call) => /from stored_files f/.test(call.sql)).length, 0);
});

test("la suppression échoue avant toute sélection si le schéma est incomplet", async () => {
  const db = makeDb([{ id: UUID, storage_key: UUID, file_size: 8 }], { missingTables: ["ika_transaction_proofs"] });
  await assert.rejects(deleteOrphans(db), /tables de référence absentes.*ika_transaction_proofs/);
  assert.equal(db.calls.filter((call) => /delete from stored_files f/.test(call.sql)).length, 0);
  assert.equal(db.calls.filter((call) => /select f\.id::text as id/.test(call.sql)).length, 0);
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
  const deleteCall = db.calls.find((call) => /delete from stored_files f/.test(call.sql));
  assert.ok(deleteCall);
  assert.match(deleteCall.sql, /ika_transaction_proofs/);
  assert.match(deleteCall.sql, /ika_publications/);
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
