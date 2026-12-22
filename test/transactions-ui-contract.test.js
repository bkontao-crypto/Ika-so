// TASK-015 — contrat d'intégration des écrans de transactions (aucune écriture financière).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const root = path.resolve(import.meta.dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

test("l'espace participant et le Owner Center sont reliés aux routes TASK-015", () => {
  const app = read("public/js/app.js");
  const chrome = read("public/js/components/chrome.js");
  const page = read("public/js/pages/transactions.js");
  const owner = read("public/js/owner/main.js");
  const admin = read("public/js/owner/v-transactions.js");
  assert.ok(app.includes('"transactions", "transactionsPage"'));
  assert.ok(chrome.includes('href: "#/transactions"'));
  assert.ok(page.includes('api("/me/transactions")'));
  assert.match(page, /id: "tx-detail"/);
  assert.match(page, /"aria-controls": "tx-detail"/);
  assert.match(page, /onClick: \(event\) => openDetail\(item\.id, event\.currentTarget\)/);
  assert.match(page, /detail\.scrollIntoView/);
  assert.match(page, /"Réessayer"/);
  assert.ok(page.includes("/confirm"));
  assert.ok(page.includes("/proofs"));
  assert.ok(owner.includes("transactions: transactionsView"));
  assert.ok(owner.includes('transactions: "trust"'));
  assert.ok(admin.includes('api("/staff/transactions")'));
  assert.ok(admin.includes("/status"));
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

test("les nouveaux modules et leurs points d'entrée sont syntaxiquement valides", () => {
  for (const file of ["public/js/pages/transactions.js", "public/js/owner/v-transactions.js", "public/js/owner/main.js", "public/js/app.js"]) {
    const result = spawnSync(process.execPath, ["--check", path.join(root, file)], { encoding: "utf8" });
    assert.equal(result.status, 0, `${file}: ${result.stderr || result.stdout}`);
  }
});
