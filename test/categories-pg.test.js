// Migration 140 : chaque catégorie annoncée par le code est acceptée par la base.
import test from "node:test";
import assert from "node:assert/strict";
import { pgSetup, skip } from "./helpers/pg-app.js";
import { CATEGORIES, isDwelling, isProfessional } from "../server/lib/rules.js";

test("catégories : code et base alignés sur 15 valeurs", { skip }, async (t) => {
  const { db } = await pgSetup(t, { startServer: false });
  const [{ def }] = await db.query(
    "select pg_get_constraintdef(oid) as def from pg_constraint where conname = 'ika_listings_category_check'");
  const rows = await db.query("select code from ika_categories");
  assert.equal(CATEGORIES.length, 15);
  for (const c of CATEGORIES) {
    assert.ok(def.includes(`'${c}'`), c);
    assert.ok(rows.some((r) => r.code === c), c);
  }
  assert.ok(isDwelling("Villa") && isProfessional("Entrepôt") && !isDwelling("Hôtel"));
});

test("catégories : aucun libellé en double (migration 142)", { skip }, async (t) => {
  const { db } = await pgSetup(t, { startServer: false });
  const doubles = await db.query("select label from ika_categories group by label having count(*) > 1");
  assert.deepEqual(doubles, []);
  const [{ n }] = await db.query("select count(*)::int as n from ika_categories");
  assert.equal(n, 15);
});
