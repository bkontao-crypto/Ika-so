// Journal financier (Phase 5, lot 2) : écran Owner Center. Formats purs vérifiés sous Node ; l'écran lui-même est contrôlé par lecture du source (pas de navigateur ici).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TYPE_LABEL, ORIGIN_LABEL, money, signed, whenText, providerRefText, filtersToQuery } from "../public/js/owner/journal-format.js";
import { ENTRY_TYPES, ORIGINS } from "../server/services/financial-journal.js";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const flat = (s) => s.replace(/[\s\u202f\u00a0]/g, " ");
const view = read("public/js/owner/v-journal.js");
const format = read("public/js/owner/journal-format.js");
const main = read("public/js/owner/main.js");

test("money : XOF sans décimale, devise à deux décimales, signe, valeur non sûre", () => {
  assert.equal(flat(money(25000, "XOF")), "25 000 FCFA");
  assert.equal(flat(money(-25000, "XOF")), "−25 000 FCFA");
  assert.equal(flat(money(1250, "EUR")), "12,50 EUR");
  assert.equal(money(Number.MAX_SAFE_INTEGER + 2, "XOF"), "—");
  assert.equal(money(1.5, "XOF"), "—");
  assert.equal(money(null, "XOF"), "—");
});

test("signed : « + » seulement devant une entrée", () => {
  assert.equal(flat(signed(500, "XOF")), "+500 FCFA");
  assert.equal(flat(signed(-500, "XOF")), "−500 FCFA");
  assert.equal(flat(signed(0, "XOF")), "0 FCFA");
});

test("deux devises ne sont jamais fusionnées dans un même libellé", () => {
  assert.notEqual(flat(money(1000, "XOF")), flat(money(1000, "EUR")));
});

test("providerRefText : un remboursement sans référence le dit, le champ n'est pas masqué", () => {
  assert.equal(providerRefText({ type: "REFUND", providerRef: null }), "non renseignée");
  assert.equal(providerRefText({ type: "REFUND", providerRef: "" }), "non renseignée");
  assert.equal(providerRefText({ type: "COLLECTION", providerRef: null }), "—");
  assert.equal(providerRefText({ type: "COLLECTION", providerRef: "ref-1" }), "ref-1");
});

test("whenText : date de l'événement en UTC, dite telle quelle", () => {
  assert.match(whenText("2026-11-29T20:04:00.000Z"), /UTC$/);
  assert.equal(whenText(null), "—");
});

test("filtersToQuery : champs connus et non vides seulement, devise en majuscules", () => {
  const q = new URLSearchParams(filtersToQuery({ type: " REFUND ", currency: "xof", origin: "", from: "2026-11-01", paymentId: "p1", inconnu: "x", limit: 50 }));
  assert.equal(q.get("type"), "REFUND");
  assert.equal(q.get("currency"), "XOF");
  assert.equal(q.get("from"), "2026-11-01");
  assert.equal(q.get("paymentId"), "p1");
  assert.equal(q.get("limit"), "50");
  assert.equal(q.has("origin"), false);
  assert.equal(q.has("inconnu"), false);
  assert.equal(filtersToQuery({}), "");
});

test("tous les types et origines du serveur ont un libellé français", () => {
  for (const t of ENTRY_TYPES) assert.ok(TYPE_LABEL[t], `libellé manquant : ${t}`);
  for (const o of ORIGINS) assert.ok(ORIGIN_LABEL[o], `libellé manquant : ${o}`);
});

test("l'écran est en lecture seule : aucune méthode d'écriture, aucun export, aucun dialogue de saisie", () => {
  assert.doesNotMatch(view, /method:\s*"(POST|PUT|PATCH|DELETE)"/i);
  assert.doesNotMatch(view, /\.csv|\.xlsx|Blob\(|download/i);
  assert.doesNotMatch(view, /confirmDialog|formDialog/);
});

test("l'écran n'appelle que les deux routes de lecture du journal", () => {
  const calls = [...view.matchAll(/\bapi\(\s*`([^`]+)`/g)].map((m) => m[1].split("?")[0]);
  assert.deepEqual([...new Set(calls)].sort(), ["/staff/economy/journal", "/staff/economy/journal/totals"]);
});

test("aucune injection de HTML ni style en ligne dans l'écran", () => {
  assert.doesNotMatch(view + format, /innerHTML|outerHTML|insertAdjacentHTML|document\.write/);
  assert.doesNotMatch(view + format, /setAttribute\(\s*"style"|style=/);
  assert.doesNotMatch(format, /\bdocument\b|\bwindow\b/);
});

test("l'écran signale l'essai, explique la séparation des devises et garde un état vide honnête", () => {
  assert.match(view, /pill\("warn", "Essai"\)/);
  assert.match(view, /aucun total ne mélange deux devises/);
  assert.match(view, /Aucune écriture ne correspond/);
  assert.match(view, /Charger la suite/);
});

test("menu : « Journal financier » dans Commerce & finances, branché sur journalView, réservé au Superadmin", () => {
  assert.match(main, /import \{ journalView \} from "\.\/v-journal\.js";/);
  assert.match(main, /\["journal", "scroll", "Journal financier"/);
  assert.match(main, /journal: journalView/);
  const group = main.match(/\["Commerce & finances", "wallet", \[[\s\S]*?\]\]\],/)?.[0] ?? "";
  assert.match(group, /"journal"/);
  assert.doesNotMatch(main.match(/const MODULE_OF = \{[^}]*\}/s)?.[0] ?? "", /journal/);
});

test("le bloc du tableau ne fait pas déborder la page : il a « min-width: 0 » dans la grille (classe « grow »)", () => {
  assert.match(view, /const listBox = h\("div", \{ class: "grow" \}\)/);
  const css = read("public/css/owner.css");
  assert.match(css, /\.grow\{[^}]*min-width:0/);
  assert.match(css, /\.tablewrap\{[^}]*overflow:auto/);
});
