// Migration 146 : « à corriger » et « suspendue ».
import test from "node:test";
import assert from "node:assert/strict";
import { pgSetup, skip } from "./helpers/pg-app.js";
import { createModeration } from "../server/services/moderation.js";
import { assertDecision, statusAfterOwnerEdit } from "../server/lib/rules.js";

test("statuts : motifs obligatoires et retour en modération après correction", () => {
  assert.throws(() => assertDecision("CORRECTION", ""));
  assert.throws(() => assertDecision("SUSPEND", ""));
  assertDecision("REACTIVATE", "");
  assert.equal(statusAfterOwnerEdit("CORRECTION"), "PENDING");
  assert.equal(statusAfterOwnerEdit("SUSPENDED"), "SUSPENDED");
});

test("statuts : la base accepte les deux nouveaux statuts", { skip }, async (t) => {
  const { db } = await pgSetup(t, { startServer: false });
  const [{ def }] = await db.query("select pg_get_constraintdef(oid) as def from pg_constraint where conname = 'ika_listings_status_check'");
  assert.ok(def.includes("CORRECTION") && def.includes("SUSPENDED"));
});

test("statuts : suspendre, remettre en ligne, demander des corrections", { skip }, async (t) => {
  const { db, register } = await pgSetup(t, {});
  const owner = await register();
  await db.query(
    `insert into ika_listings (id, owner_id, title, category, transaction_type, price, neighborhood, surface_label, road_access, description, status, image_url, owner_name, owner_phone, owner_role)
     values ('l1', $1, 'Terrain à vendre', 'Terrain', 'Vente', 1000000, 'Kalaban', '300 m2', 'Goudron', 'Description du terrain', 'PUBLISHED', '/x.webp', 'Awa', '+22370000000', 'Propriétaire')`, [owner.id]);
  const notes = [];
  const engagement = { notify: async (_u, n) => notes.push(n.kind), onPublished: async () => ({ notified: 0 }) };
  const accounts = { requirePermission: async () => {}, audit: async () => {} };
  const moderation = createModeration({ db }, accounts, engagement);
  const status = async () => (await db.query("select status from ika_listings where id = 'l1'"))[0].status;

  await assert.rejects(moderation.decide("s", "l1", "CORRECTION", "Photo floue"), /déjà traitée/);
  await moderation.decide("s", "l1", "SUSPEND", "Annonce signalée");
  assert.equal(await status(), "SUSPENDED");
  await moderation.decide("s", "l1", "REACTIVATE", "");
  assert.equal(await status(), "PUBLISHED");
  await db.query("update ika_listings set status = 'PENDING' where id = 'l1'");
  await moderation.decide("s", "l1", "CORRECTION", "Photo floue");
  assert.equal(await status(), "CORRECTION");
  assert.deepEqual(notes, ["LISTING_SUSPENDED", "LISTING_APPROVED", "LISTING_CORRECTION"]);
});
