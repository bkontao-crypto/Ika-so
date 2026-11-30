// Écran Owner Center « Règles de répartition » (TASK-011 étape 4) : contrôles statiques (le navigateur n'est pas chargé ici).
// Menu et vue branchés, appels limités aux routes du moteur, interrupteur et activation toujours confirmés, colonne bornée (pas de débordement),
// ventilation du journal affichée hors des totaux.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const view = read("public/js/owner/v-split.js");
const main = read("public/js/owner/main.js");

test("menu et vue : entrée « Règles de répartition » branchée sur splitView", () => {
  assert.match(main, /\["split", "swap", "Règles de répartition"/);
  assert.match(main, /split: splitView/);
  assert.match(main, /import \{ splitView \} from "\.\/v-split\.js"/);
});

test("appels réseau limités aux routes du moteur ; actions sensibles confirmées", () => {
  const paths = [...view.matchAll(/api\(`([^`]+)`/g), ...view.matchAll(/api\("([^"]+)"/g)].map((m) => m[1]);
  assert.ok(paths.length >= 5);
  for (const p of paths) assert.match(p, /^\$\{BASE\}/);
  assert.match(view, /const BASE = "\/staff\/economy\/split"/);
  assert.match(view, /enabled: !enabled, confirm: true/);
  assert.equal((view.match(/confirmDialog\(/g) ?? []).length, 3, "ouvrir/couper, activer, désactiver");
  assert.doesNotMatch(view, /method: "DELETE"/);
});

test("pas de débordement : colonne bornée et bloc du tableau en « grow »", () => {
  assert.match(view, /grid-template-columns", "minmax\(0,1fr\)"/);
  assert.match(view, /const rulesBox = h\("div", \{ class: "grow" \}\)/);
});

test("journal : ventilation de la répartition affichée hors des totaux", () => {
  const journal = read("public/js/owner/v-journal.js");
  assert.match(journal, /g\.split\?\.length/);
  assert.match(journal, /Ventilation \(répartition, hors totaux\)/);
});

test("conversion du pourcentage en points de base (code de l'écran)", () => {
  const src = view.match(/export function percentToBps[\s\S]*?\n\}/)[0].replace("export ", "");
  const percentToBps = new Function(`${src}; return percentToBps;`)();
  assert.equal(percentToBps("40"), 4000);
  assert.equal(percentToBps("12,5"), 1250);
  assert.equal(percentToBps("0,01"), 1);
  assert.equal(percentToBps(""), null);
  assert.equal(percentToBps("abc"), null);
  assert.equal(percentToBps("-3"), null);
});
