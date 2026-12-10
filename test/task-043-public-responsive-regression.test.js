import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("la page publique conserve ses points d'entrée mobiles et son viewport", async () => {
  const html = await read("../public/index.html");
  const css = await read("../public/css/refonte.css");
  assert.match(html, /name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"/);
  assert.match(html, /<a class="sr-only" href="#app">Aller au contenu<\/a>/);
  assert.match(html, /<main id="app" tabindex="-1"><\/main>/);
  assert.match(html, /<nav class="bottom-nav" id="nav-bottom" aria-label="Navigation mobile"><\/nav>/);
  assert.match(css, /@media\s*\(max-width:\s*1100px\)\s*\{[^}]*\.main-nav\s*\{\s*display:\s*none/);
  assert.match(css, /@media\s*\(max-width:\s*1100px\)\s*\{[^}]*\.rx-menu-btn\s*\{\s*display:\s*grid/);
  assert.match(css, /@media\s*\(min-width:\s*1101px\)\s*\{\s*\.bottom-nav\s*\{\s*display:\s*none/);
});

test("les grilles publiques restent fluides sur mobile et tablette", async () => {
  const css = await read("../public/css/refonte.css");
  assert.match(css, /\.rx-cats\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(css, /@media\s*\(min-width:\s*860px\)\s*\{\s*\.rx-cats\s*\{\s*grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(css, /\.listing-grid\s*\{[^}]*repeat\(auto-fill,\s*minmax\(min\(100%,\s*300px\),\s*1fr\)\)/);
  assert.match(css, /\.foot-grid\s*\{[^}]*grid-template-columns:\s*1fr/);
  assert.match(css, /@media\s*\(min-width:\s*760px\)\s*\{\s*\.foot-grid\s*\{\s*grid-template-columns:\s*1\.5fr repeat\(3,\s*1fr\)/);
  assert.match(css, /img, video, svg\\s*\\{\\s*max-width:\\s*100%\\s*;?\\s*\\}/);
});

test("les filtres, la navigation mobile et les préférences de mouvement sont protégés", async () => {
  const css = await read("../public/css/refonte.css");
  assert.match(css, /\.rx-search-form\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(css, /@media\s*\(min-width:\s*960px\)\s*\{[^}]*\.rx-search-form\s*\{\s*grid-template-columns:\s*1\.15fr 1fr 1fr 1fr auto/);
  assert.match(css, /@media\s*\(max-width:\s*560px\)\s*\{\s*\.search-card form\.filters,\s*\.search-card \.filters\s*\{\s*grid-template-columns:\s*1fr !important/);
  assert.match(css, /@media\s*\(max-width:\s*1099px\)\s*\{\s*\.bottom-nav\s*\{[^}]*position:\s*fixed/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
});
