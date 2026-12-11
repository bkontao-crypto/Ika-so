import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

// Garde-fou : le correctif responsive de l'Owner Center doit rester le DERNIER
// CSS chargé, sinon les media queries de owner.css (écrites avant les règles de
// base) perdent la cascade et les colonnes ne s'empilent plus sur téléphone.
test("owner.html charge owner-responsive.css en dernier", async () => {
  const html = await read("../public/owner.html");
  const links = [...html.matchAll(/<link rel="stylesheet" href="\/css\/([^"]+)">/g)].map((m) => m[1]);
  assert.ok(links.length > 0, "aucune feuille de style trouvée");
  assert.equal(links.at(-1), "owner-responsive.css");
  assert.ok(links.includes("owner-hero.css"));
});

test("le correctif empile les colonnes et garde une carte KPI par ligne sur téléphone", async () => {
  const css = await read("../public/css/owner-responsive.css");
  // La piste de la coque doit pouvoir rétrécir sous la largeur du contenu.
  assert.match(css, /\.shell\s*\{\s*grid-template-columns:\s*minmax\(0,\s*1fr\)/);
  // Les marges automatiques de .content ne doivent plus annuler l'étirement.
  assert.match(css, /\.content\s*\{\s*width:\s*100%/);
  // Paliers d'empilement ré-énoncés après les règles de base.
  assert.match(css, /@media \(max-width: 1280px\)[\s\S]*?\.split\s*\{\s*grid-template-columns:\s*minmax\(0,\s*1fr\)/);
  assert.match(css, /@media \(max-width: 1100px\)[\s\S]*?\.cols2[\s\S]*?grid-template-columns:\s*minmax\(0,\s*1fr\)/);
  // Une seule carte par ligne : .stats, .mini-stats et .ob-grid.
  assert.match(css, /@media \(max-width: 640px\)[\s\S]*?\.stats,[\s\S]*?\.mini-stats,[\s\S]*?\.ob-grid[\s\S]*?grid-template-columns:\s*minmax\(0,\s*1fr\)\s*!important/);
  assert.match(css, /\.stats > \.stat\s*\{[\s\S]*?width:\s*100%\s*!important/);
});

test("les feuilles d'indicateurs ne forcent plus deux cartes par ligne sur téléphone", async () => {
  const [insights, observatory] = await Promise.all([
    read("../public/css/owner-insights.css"),
    read("../public/css/owner-observatory.css"),
  ]);
  assert.doesNotMatch(insights, /@media\(max-width:640px\)\{\.mini-stats[^}]*repeat\(2/);
  assert.doesNotMatch(observatory, /@media\(max-width:640px\)\{\.ob-grid\{grid-template-columns:repeat\(2/);
  assert.match(insights, /@media\(max-width:640px\)\{\.mini-stats[^}]*minmax\(0,1fr\)/);
  assert.match(observatory, /@media\(max-width:640px\)\{\.ob-grid\{grid-template-columns:minmax\(0,1fr\)/);
});

test("les tableaux restent bornés dans un conteneur défilant sur petit écran", async () => {
  const css = await read("../public/css/owner-responsive.css");
  assert.match(css, /\.tablewrap:not\(\.rt-wrap\)\s*\{[\s\S]*?overflow-x:\s*auto[\s\S]*?min-width:\s*0/);
  assert.match(css, /\.tablewrap\s*\{\s*max-width:\s*100%/);
});
