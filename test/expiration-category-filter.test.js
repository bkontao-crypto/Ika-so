import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [dom, expirations] = await Promise.all([
  readFile(new URL("../public/js/dom.js", import.meta.url), "utf8"),
  readFile(new URL("../public/js/owner/v-expirations.js", import.meta.url), "utf8"),
]);

test("le filtre Superadmin des expirations reprend toutes les catégories partagées", () => {
  const declaration = /export const CATEGORIES = (\[[^\]]*\]);/.exec(dom);
  assert.ok(declaration, "la liste canonique CATEGORIES doit exister dans dom.js");
  const categories = JSON.parse(declaration[1]);

  assert.deepEqual(categories, [
    "Terrain",
    "Maison",
    "Appartement",
    "Studio",
    "Local commercial",
    "Bureau",
    "Villa",
    "Chambre",
    "Immeuble",
    "Magasin",
    "Entrepôt",
    "Hôtel",
    "Résidence",
    "Propriété agricole",
    "Autre",
  ]);
  assert.match(expirations, /import \{ CATEGORIES \} from "\/js\/dom\.js";/);
  assert.match(expirations, /select\("category", \[\["", "Tous types de bien"\], \.\.\.CATEGORIES\.map\(\(category\) => \[category, category\]\)\]\)/);
});
