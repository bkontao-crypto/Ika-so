import test from "node:test";
import assert from "node:assert/strict";
import { applyRetention } from "../server/lib/retention.js";

function retentionDb({ storageKey = "supabase:private-documents/advertiser-applications/expired.pdf" } = {}) {
  const calls = [];
  const query = async (sql, params = []) => {
    calls.push({ sql, params });
    if (/select f\.id::text as id/.test(sql)) return [];
    if (/select id, documents from ika_advertiser_applications/.test(sql)) {
      return [{ id: "app-expired", documents: [{ id: "doc1", fileId: "file-1", label: "RCCM" }] }];
    }
    if (/select storage_key from stored_files/.test(sql)) return [{ storage_key: storageKey }];
    if (/with d as/.test(sql)) return [{ n: 0 }];
    return [];
  };
  return { calls, query, transaction: async (fn) => fn({ query }) };
}

test("rétention : conserve les références SQL si la suppression Supabase échoue", async () => {
  const db = retentionDb();
  const storage = { remove: async () => { throw new Error("storage unavailable"); } };
  const done = await applyRetention(db, { actor: "test", fileStorage: storage });
  const app = done.find((x) => x.key === "application_documents");
  assert.equal(app.count, 0);
  assert.equal(app.pending, 1);
  assert.ok(!db.calls.some((x) => /delete from stored_files/.test(x.sql)));
  const update = db.calls.find((x) => /update ika_advertiser_applications set documents/.test(x.sql));
  assert.equal(JSON.parse(update.params[1]).length, 1);
});

test("rétention : retire l'objet privé puis sa référence et conserve la décision annonceur", async () => {
  const db = retentionDb();
  const removed = [];
  const storage = { remove: async (input) => { removed.push(input); return true; } };
  const done = await applyRetention(db, { actor: "test", fileStorage: storage });
  const app = done.find((x) => x.key === "application_documents");
  assert.equal(app.count, 1);
  assert.equal(app.pending, 0);
  assert.deepEqual(removed, [{ bucket: "private-documents", objectKey: "advertiser-applications/expired.pdf" }]);
  assert.ok(db.calls.some((x) => /delete from stored_files/.test(x.sql) && x.params[0] === "file-1"));
  const update = db.calls.find((x) => /update ika_advertiser_applications set documents/.test(x.sql));
  assert.deepEqual(JSON.parse(update.params[1]), []);
  assert.ok(!db.calls.some((x) => /delete from ika_advertiser_applications/.test(x.sql)));
});

test("rétention : conserve le comportement des anciens fichiers BYTEA", async () => {
  const db = retentionDb({ storageKey: "file-1" });
  const storage = { remove: async () => { throw new Error("ne doit pas être appelé"); } };
  const done = await applyRetention(db, { actor: "test", fileStorage: storage });
  assert.equal(done.find((x) => x.key === "application_documents").count, 1);
  assert.ok(db.calls.some((x) => /delete from stored_files/.test(x.sql) && x.params[0] === "file-1"));
});
