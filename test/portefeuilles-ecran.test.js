// Portefeuilles (Phase 5, lot 4, TASK-012 étape 3) : écrans Owner Center et espace de l'apporteur. Formats purs vérifiés sous Node ;
// les écrans eux-mêmes sont contrôlés par lecture du source (pas de navigateur ici).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { WALLET_LABEL, WALLET_NOTE_STAFF, PARTNER_STATUS_LABEL, amountLines, historyLabel } from "../public/js/owner/wallet-format.js";
import { LABEL } from "../server/services/wallets.js";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const flat = (s) => s.replace(/[\s\u202f\u00a0]/g, " ");
const view = read("public/js/owner/v-wallets.js");
const format = read("public/js/owner/wallet-format.js");
const main = read("public/js/owner/main.js");
const page = read("public/js/pages/apporteur.js");

test("le libellé du solde est celui du serveur, sans mot bancaire", () => {
  assert.equal(WALLET_LABEL, LABEL);
  assert.doesNotMatch(WALLET_LABEL + WALLET_NOTE_STAFF.replace(/n'est ni un compte bancaire ni de la monnaie électronique/, ""), /compte bancaire|virement|retrait possible/i);
  assert.match(WALLET_NOTE_STAFF, /ni un compte bancaire ni de la monnaie électronique/);
});

test("amountLines : une ligne par devise, l'essai séparé, jamais de somme entre devises", () => {
  const rows = [{ currency: "XOF", test: false, available: 5000 }, { currency: "XOF", test: true, available: 700 }, { currency: "EUR", test: false, available: 1250 }];
  const lines = amountLines(rows, "available");
  assert.equal(lines.length, 3);
  assert.equal(flat(lines[0].text), "5 000 FCFA");
  assert.equal(lines[1].test, true);
  assert.equal(flat(lines[2].text), "12,50 EUR");
  assert.deepEqual(amountLines([], "available"), []);
  assert.deepEqual(amountLines(undefined, "available"), []);
});

test("amountLines : une ligne des commissions d'apporteurs (sans champ « test ») n'est pas un essai", () => {
  assert.equal(amountLines([{ currency: "XOF", pending: 100 }], "pending")[0].test, false);
});

test("historyLabel : commission au solde, reprise (négative), versement, autre type", () => {
  assert.equal(historyLabel({ type: "PARTNER_COMMISSION", amount: 500 }), "Commission au solde");
  assert.equal(historyLabel({ type: "PARTNER_COMMISSION", amount: -500 }), "Commission reprise");
  assert.equal(historyLabel({ type: "PAYOUT", amount: -500 }), "Versement");
  assert.equal(historyLabel({ type: "REFUND", amount: -500 }), "Remboursement");
  assert.equal(historyLabel({ type: "INCONNU", amount: 1 }), "INCONNU");
});

test("tous les statuts d'apporteur ont un libellé français", () => {
  for (const s of ["PENDING", "ACTIVE", "SUSPENDED", "REJECTED"]) assert.ok(PARTNER_STATUS_LABEL[s], `libellé manquant : ${s}`);
});

test("écran Owner Center : soldes en lecture seule, un seul appel d'écriture (l'interrupteur, avec confirmation)", () => {
  assert.doesNotMatch(view, /method:\s*"(POST|PATCH|DELETE)"/i);
  assert.equal((view.match(/method:\s*"PUT"/g) ?? []).length, 1);
  assert.match(view, /api\(SWITCH, \{ method: "PUT", body: \{ enabled: !enabled, confirm: true \} \}\)/);
  assert.match(view, /confirmDialog\(/);
  assert.doesNotMatch(view + format, /\.csv|\.xlsx|Blob\(|download/i);
});

test("écran Owner Center : n'appelle que les routes des portefeuilles et l'interrupteur", () => {
  assert.match(view, /const WALLETS = "\/staff\/economy\/wallets";/);
  assert.match(view, /const SWITCH = "\/staff\/economy\/referral\/journal";/);
  const calls = [...view.matchAll(/\bapi\(\s*([^,)]+)/g)].map((m) => m[1].trim()).filter((c) => c !== "SWITCH");
  assert.deepEqual([...new Set(calls)].sort(), ["WALLETS", "`${WALLETS}/${encodeURIComponent(id)}`"].sort());
});

test("aucune injection de HTML ni style en ligne dans les écrans du personnel", () => {
  assert.doesNotMatch(view + format, /innerHTML|outerHTML|insertAdjacentHTML|document\.write/);
  assert.doesNotMatch(view + format, /setAttribute\(\s*"style"|style=/);
  assert.doesNotMatch(format, /\bdocument\b|\bwindow\b/);
});

test("l'écran signale l'essai, garde un état vide honnête et dit que ce n'est pas un compte bancaire", () => {
  assert.match(view, /pill\("warn", "Essai"\)/);
  assert.match(view, /Aucun portefeuille/);
  assert.match(view, /ni de la monnaie électronique/);
  assert.match(view, /Aucun total ne mélange deux devises/);
});

test("menu : « Portefeuilles » dans Gestion économique, branché sur walletsView, réservé au Superadmin", () => {
  assert.match(main, /import \{ walletsView \} from "\.\/v-wallets\.js";/);
  assert.match(main, /\["wallets", "wallet", "Portefeuilles"/);
  assert.match(main, /wallets: walletsView/);
  const group = main.match(/\["Gestion économique", "wallet", \[[\s\S]*?\]\]\],/)?.[0] ?? "";
  assert.match(group, /"wallets"/);
  assert.doesNotMatch(main.match(/const MODULE_OF = \{[^}]*\}/s)?.[0] ?? "", /wallets/);
});

test("le bloc du tableau a « min-width: 0 » dans la grille (classe « grow »)", () => {
  assert.match(view, /const listBox = h\("div", \{ class: "grow" \}\)/);
});

test("espace de l'apporteur : portefeuille en lecture seule à la place de « Paiements reçus : aucun »", () => {
  assert.doesNotMatch(page, /Paiements reçus : aucun/);
  assert.match(page, /api\("\/me\/wallet"\)/);
  assert.doesNotMatch(page, /api\("\/me\/wallet"[^)]*method/);
  assert.match(page, /function walletBlock\(w\)/);
  assert.match(page, /walletBlock\(wallet\)/);
  assert.match(page, /p\?\.status === "ACTIVE" \? await api\("\/me\/wallet"\)\.catch\(\(\) => null\) : null/);
  assert.match(page, /\(essai\)/);
});
