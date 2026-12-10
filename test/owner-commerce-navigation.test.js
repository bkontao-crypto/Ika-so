// TASK-039 / Lot 4 : navigation Commerce & finances et compatibilité du catalogue.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const main = read("../public/js/owner/main.js");
const economy = read("../public/js/owner/v-economy.js");
const monetization = read("../server/services/monetization.js");
const nav = main.match(/const NAV = \[([\s\S]*?)\n\];/)?.[1] ?? "";

function group(name) {
  const start = nav.indexOf(`["${name}"`);
  if (start < 0) return "";
  const next = nav.indexOf('\n  ["', start + 1);
  return nav.slice(start, next < 0 ? nav.length : next);
}

test("la navigation présente un seul groupe Commerce & finances", () => {
  assert.equal((nav.match(/\["Commerce & finances"/g) ?? []).length, 1);
  assert.doesNotMatch(nav, /Paiements & Premium|Gestion économique/);
  const commerce = group("Commerce & finances");
  for (const id of ["economy", "catalog", "agency-plans", "orders", "payments", "subscriptions", "premium-funnel", "payment-settings", "referral", "journal", "split", "wallets", "payouts", "notification-billing"]) {
    assert.match(commerce, new RegExp(`\\["${id}"`), `${id} doit rester accessible dans Commerce & finances`);
  }
});

test("les demandes et la confiance sont rangées dans leurs domaines", () => {
  assert.match(group("Demandes & modération"), /\["requests"/);
  assert.match(group("Demandes & modération"), /\["complaints"/);
  const trust = group("Confiance & vérifications");
  for (const id of ["trust", "star-requests", "star-settings"]) assert.match(trust, new RegExp(`\\["${id}"`));
});

test("les anciennes préférences de groupes restent compatibles après renommage", () => {
  assert.match(main, /saved\.has\("Paiements & Premium"\)/);
  assert.match(main, /saved\.has\("Gestion économique"\)/);
  assert.match(main, /saved\.add\("Commerce & finances"\)/);
  assert.match(main, /saved\.delete\("Paiements & Premium"\)/);
  assert.match(main, /saved\.delete\("Gestion économique"\)/);
});

test("le catalogue affiche les correspondances avec le référentiel historique", () => {
  assert.match(monetization, /legacyOfferCode: r\.legacy_offer_code/);
  assert.match(economy, /Code historique \(ika_offers\)/);
  assert.match(economy, /p\.legacyOfferCode/);
  assert.match(economy, /Correspondances historiques/);
  assert.match(economy, /Non associé/);
});

test("la modification d'un produit conserve sa correspondance historique", () => {
  const update = monetization.match(/update ika_commercial_products set([\s\S]*?)where code = \$1 returning \*/);
  assert.ok(update, "la mise à jour du produit doit rester présente");
  assert.doesNotMatch(update[1], /legacy_offer_code/, "la correspondance historique ne doit pas être réécrite par le formulaire courant");
});
