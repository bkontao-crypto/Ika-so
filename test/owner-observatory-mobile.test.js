import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("les mini-courbes de l'Observatoire affichent une échelle verticale et un axe temporel", async () => {
  const source = await read("../public/js/owner/v-observatory.js");
  const start = source.indexOf("function spark(values, stroke)");
  const end = source.indexOf("\nfunction delta(", start);
  assert.ok(start >= 0 && end > start, "fonction spark introuvable");
  const spark = source.slice(start, end);
  assert.match(spark, /class: "ob-axis-grid"/);
  assert.match(spark, /class: "ob-axis-line"/);
  assert.match(spark, /class: "ob-axis-label"/);
  assert.match(spark, /"Début"/);
  assert.match(spark, /"Fin"/);
  assert.match(spark, /aria-label/);
  const css = await read("../public/css/owner-observatory.css");
  assert.match(css, /\.ob-axis-grid\s*\{/);
  assert.match(css, /\.ob-axis-line\s*\{/);
  assert.match(css, /\.ob-axis-label\s*\{/);
});

test("le bouton de retour au site ne peut pas disparaître dans l'en-tête mobile", async () => {
  const css = await read("../public/css/owner-responsive.css");
  assert.match(css, /@media\s*\(max-width:\s*520px\)[\s\S]*?\.topright\s*\{\s*flex:\s*0\s+0\s+auto/);
  assert.match(css, /\.topright\s*\.site-back\s*\{\s*order:\s*2;\s*position:\s*relative;\s*z-index:\s*16/);
  const compact = css.split("@media (max-width: 360px)")[1] || "";
  assert.match(compact, /\.topright \.search,\s*\.topright \.site-back,\s*\.topright \.iconbtn\s*\{\s*width: 32px;\s*min-width: 32px;\s*height: 32px;/);
});


test("la petite maison décorative reste ancrée en haut à droite de chaque bandeau mobile", async () => {
  const css = await read("../public/css/owner-responsive.css");
  const block = css.split("TASK-048 — la petite maison décorative")[1] || "";
  assert.match(block, /@media \(max-width: 900px\)[\s\S]*?\.welcome > \.hero-art\s*\{[\s\S]*?position: absolute !important;[\s\S]*?top: 12px !important;[\s\S]*?right: 12px !important;[\s\S]*?transform: none !important;/);
  assert.match(block, /@media \(max-width: 360px\)[\s\S]*?\.welcome > \.hero-art\s*\{[\s\S]*?top: 10px !important;[\s\S]*?right: 10px !important;/);
  const shell = await read("../public/js/owner/modern-shell.js");
  assert.match(shell, /class: "hero-art"/);
  assert.match(shell, /w\.append\(heroArt\(\)\)/);
});
