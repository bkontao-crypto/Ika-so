import assert from "node:assert/strict";
import test from "node:test";
import { createInspections } from "../server/services/inspections.js";

const PNG = `data:image/png;base64,${Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0]).toString("base64")}`;
const FILE_ID = "11111111-1111-4111-8111-111111111111";

function setup({ failAudit = false, stored = { storage_key: "supabase:private-documents/inspections/a.png", content: Buffer.alloc(0) } } = {}) {
  const calls = { uploads: [], removed: [], inserts: [] };
  const run = async (sql, params) => {
    if (/from ika_listing_inspections i join ika_listings l/.test(sql) && /where i\.id = \$1/.test(sql)) return [{ id: "v1", listing_id: "l1", status: "REQUESTED", owner_id: "owner" }];
    if (/^update ika_listing_inspections/.test(sql)) return [{ id: "v1" }];
    if (/insert into stored_files/.test(sql)) calls.inserts.push(params);
    if (/select f\.mime_type/.test(sql)) return [{ mime_type: "image/png", ...stored }];
    return [];
  };
  const fileStorage = {
    upload: async ({ bucket, folder }) => { calls.uploads.push({ bucket, folder }); return { bucket, objectKey: `${folder}/a.png` }; },
    download: async () => ({ buffer: Buffer.from("distant") }),
    remove: async (ref) => { calls.removed.push(ref); },
  };
  const accounts = { requirePermission: async () => ({}), audit: async () => { if (failAudit) throw new Error("audit en panne"); } };
  const service = createInspections({ db: { query: run, transaction: (fn) => fn({ query: run }) }, accounts, notify: async () => {}, fileStorage });
  return { service, calls };
}

test("une photo de visite part dans le bucket privé, sans contenu en base", async () => {
  const { service, calls } = setup();
  await service.submit("staff", "v1", { photos: [PNG] });
  assert.deepEqual(calls.uploads, [{ bucket: "private-documents", folder: "inspections" }]);
  assert.match(calls.inserts[0][1], /^supabase:private-documents\//);
  assert.equal(calls.inserts[0][4].length, 0);
});

test("transaction en échec : l'objet envoyé est retiré", async () => {
  const { service, calls } = setup({ failAudit: true });
  await assert.rejects(service.submit("staff", "v1", { photos: [PNG] }), /audit en panne/);
  assert.equal(calls.removed.length, 1);
});

test("lecture : Supabase pour les nouvelles photos, BYTEA pour les anciennes", async () => {
  const remote = await setup().service.photo("l1", FILE_ID);
  assert.equal(remote.content.toString(), "distant");
  const legacy = await setup({ stored: { storage_key: FILE_ID, content: Buffer.from("ancien") } }).service.photo("l1", FILE_ID);
  assert.equal(legacy.content.toString(), "ancien");
});
