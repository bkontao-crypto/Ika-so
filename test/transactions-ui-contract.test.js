// TASK-015 — contrat d'intégration des écrans de transactions (aucune écriture financière).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

test("l'espace participant et le Owner Center sont reliés aux routes TASK-015", () => {
  const app = read("public/js/app.js");
  const chrome = read("public/js/components/chrome.js");
  const page = read("public/js/pages/transactions.js");
  const owner = read("public/js/owner/main.js");
  const admin = read("public/js/owner/v-transactions.js");
  assert.match(app, /\\/transactions\\/);
  assert.match(chrome, /href: "#\\/transactions"/);
  assert.match(page, /api\\("\/me\/transactions"\\)/);
  assert.match(page, /\/confirm/);
  assert.match(page, /\/proofs/);
  assert.match(owner, /transactions: transactionsView/);
  assert.match(owner, /transactions: "trust"/);
  assert.match(admin, /api\("\/staff\/transactions"\)/);
  assert.match(admin, /\/status/);
});

test("les interfaces n'activent aucun flux de commission, portefeuille ou retrait", () => {
  const page = read("public/js/pages/transactions.js");
  const admin = read("public/js/owner/v-transactions.js");
  for (const source of [page, admin]) {
    assert.doesNotMatch(source, /ika_financial_entries|\/wallet|\/payouts|commission_amount|commission_rate/i);
  }
  assert.match(page, /Aucune commission n'est calculée ou exigible/);
  assert.match(admin, /aucun calcul ni paiement de commission/i);
});
