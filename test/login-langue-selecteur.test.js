// Le sélecteur de langue de l'écran de connexion doit réagir au clic (onClick transmis par login.js)
// et la colonne de présentation ne doit pas être centrée verticalement face à la carte (espace vide).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../public/${p}`, import.meta.url), "utf8");

test("languageButton accepte onClick et l'attache au bouton", () => {
  const src = read("js/components/language-selector.js");
  assert.match(src, /export function languageButton\(\{[^}]*onClick\s*=\s*null/);
  assert.match(src, /addEventListener\(\s*"click"\s*,\s*onClick\s*\)/);
});

test("login.js transmet onClick au bouton de langue", () => {
  assert.match(read("js/pages/login.js"), /languageButton\(\{[^}]*onClick:/);
});

test("la colonne héro est alignée en haut (pas d'espace vide au-dessus)", () => {
  assert.match(read("css/ika-auth.css"), /\.ika-auth-hero \{ display: flex; align-self: start; \}/);
});
