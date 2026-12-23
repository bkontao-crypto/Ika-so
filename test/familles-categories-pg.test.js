// Migration 141 : le classement des catégories est modifiable et appliqué à la publication.
import test from "node:test";
import assert from "node:assert/strict";
import { pgSetup, skip } from "./helpers/pg-app.js";
import { applyFamilies, isDwelling, isProfessional, isLand } from "../server/lib/rules.js";
import { refreshFamilies } from "../server/lib/families.js";

test("familles : valeurs d'origine puis choix du Superadmin", { skip }, async (t) => {
  const { db } = await pgSetup(t, { startServer: false });
  t.after(() => applyFamilies([{ label: "Hôtel", family: "PROFESSIONAL" }]));
  const [{ n }] = await db.query("select count(*)::int as n from ika_categories where family is null");
  assert.equal(n, 0);
  await refreshFamilies(db);
  assert.ok(isProfessional("Hôtel") && isLand("Propriété agricole"));
  await db.query("update ika_categories set family = 'DWELLING' where label = 'Hôtel'");
  await refreshFamilies(db);
  assert.ok(isDwelling("Hôtel") && !isProfessional("Hôtel"));
  await assert.rejects(db.query("update ika_categories set family = 'X' where label = 'Hôtel'"), { code: "23514" });
});
