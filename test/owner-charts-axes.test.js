import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

// Garde-fou : les diagrammes du Owner Center doivent garder des indicateurs d'axe
// lisibles (dates + valeurs) et ne plus être étirés à une largeur fixe.
// Sans ces règles, les courbes redeviennent des blocs sans repère et les libellés
// se chevauchent sur téléphone.

test("les graphiques dessinent des axes avec valeurs et dates", async () => {
  const ui = await read("../public/js/owner/ui.js");
  // Graduations Y (valeurs) et X (dates) émises par le même dessinateur d'axes.
  assert.match(ui, /function drawAxes\(/);
  assert.match(ui, /class: "axis y"/);
  assert.match(ui, /class: "axis x"/);
  assert.match(ui, /class: "axis-line"/);
  assert.match(ui, /class: "grid-line"/);
  // Les titres d'axes sont optionnels mais doivent rester branchés.
  assert.match(ui, /class: "axis-title"/);
});

test("les libellés de dates ne se chevauchent pas", async () => {
  const ui = await read("../public/js/owner/ui.js");
  // Un pas d'espacement calculé sur la largeur réelle, et le dernier libellé
  // abandonné s'il touche le précédent.
  assert.match(ui, /const step = xStep \?\? Math\.max\(1, Math\.ceil\(labels\.length \/ room\)\)/);
  assert.match(ui, /x - lastX < 46/);
});

test("les courbes sont dessinées à la largeur réelle du conteneur", async () => {
  const ui = await read("../public/js/owner/ui.js");
  assert.match(ui, /function chartFrame\(/);
  assert.match(ui, /new ResizeObserver/);
  // Le SVG prend la largeur mesurée, pas une largeur fixe.
  assert.match(ui, /const width = Math\.round\(box\.clientWidth \|\| 0\)/);
  // Trait fin et constant.
  assert.match(ui, /"stroke-width": 2\.4/);
});

test("les barres empilées ne dessinent pas deux fois les dates", async () => {
  const ui = await read("../public/js/owner/ui.js");
  const start = ui.indexOf("export function stackChart");
  const end = ui.indexOf("export function sparkline");
  assert.ok(start > 0 && end > start, "stackChart introuvable");
  const body = ui.slice(start, end);
  // drawAxes pose déjà les libellés X : la boucle des barres ne doit pas en rajouter.
  const xLabels = body.match(/class: "axis x"/g) ?? [];
  assert.equal(xLabels.length, 0, "stackChart redessine les libellés X en double");
});

test("les barres horaires portent un axe des heures et une valeur maximale", async () => {
  const ui = await read("../public/js/owner/ui.js");
  const start = ui.indexOf("export function hourBars");
  assert.ok(start > 0, "hourBars introuvable");
  const body = ui.slice(start, start + 2000);
  assert.match(body, /class: "hourchart"/);
  assert.match(body, /class: "hourticks"/);
  assert.match(body, /class: "houry"/);
  assert.match(body, /class: "hourcap"/);
  assert.match(body, /Heures de la journ/);
});

test("le CSS ne force plus une largeur minimale sur les graphiques", async () => {
  const [tables, responsive] = await Promise.all([
    read("../public/css/owner-tables.css"),
    read("../public/css/owner-responsive.css"),
  ]);
  // Un min-width sur le SVG empêchait la courbe de rétrécir : elle défilait.
  assert.doesNotMatch(tables, /\.chart svg\s*\{\s*min-width:\s*\d+px/);
  assert.doesNotMatch(responsive, /\.chart svg\s*\{\s*min-width:\s*\d+px/);
  // Les styles d'axes existent et restent lisibles.
  const owner = await read("../public/css/owner.css");
  assert.match(owner, /\.chart \.axis\s*\{/);
  assert.match(owner, /\.chart \.axis-title\s*\{/);
  assert.match(owner, /\.hourchart\s*\{/);
  assert.match(owner, /\.hourticks\s*\{/);
});

test("les tableaux passent en cartes avant de devenir illisibles", async () => {
  const tables = await read("../public/css/owner-tables.css");
  // Le palier carte doit couvrir les tablettes : un tableau à 5 colonnes ne tient
  // pas dans 900 px sans devenir illisible.
  assert.match(tables, /@media \(max-width:900px\)/);
  assert.match(tables, /\.tablewrap table\.rt td::before\s*\{[\s\S]*?content:\s*attr\(data-label\)/);
});
