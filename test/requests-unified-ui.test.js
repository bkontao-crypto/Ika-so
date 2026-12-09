import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("../public/js/owner/v-modules.js", import.meta.url), "utf8");

test("file centrale : charge les listes métier seulement pour les modules accessibles", () => {
  assert.match(source, /api\("\/staff\/requests-hub"\)/);
  assert.match(source, /keys\.has\("advertisers"\)[\s\S]{0,100}\/staff\/advertiser-applications\?status=OPEN/);
  assert.match(source, /keys\.has\("listings"\)[\s\S]{0,100}\/staff\/queue/);
  assert.match(source, /keys\.has\("featured"\)[\s\S]{0,100}\/staff\/featured-requests/);
  assert.match(source, /keys\.has\("premium"\)[\s\S]{0,100}\/staff\/premium-requests/);
});

test("file centrale : garde les endpoints de décision propres à chaque métier", () => {
  assert.match(source, /\/staff\/advertiser-applications\/\$\{enc\(r\.id\)\}\/decide/);
  assert.match(source, /\/staff\/listings\/\$\{enc\(r\.id\)\}\/decision/);
  assert.match(source, /\/staff\/featured-requests\/\$\{enc\(r\.id\)\}\/decision/);
  assert.match(source, /\/staff\/premium-requests\/\$\{enc\(r\.id\)\}\/decision/);
  assert.match(source, /premiumSteps\(r, refresh\)/);
});

test("file centrale : les quatre anciens panneaux de demandes ne sont plus montés ailleurs", () => {
  assert.doesNotMatch(source, /featuredRequestsPanel/);
  assert.doesNotMatch(source, /applicationsPanel/);
  assert.doesNotMatch(source, /premiumRequestsPanel/);
  const listings = source.slice(source.indexOf("export const listingsView"), source.indexOf("// ---------- Permissions du personnel"));
  const agencies = source.slice(source.indexOf("export const agenciesView"), source.indexOf("// Pièces justificatives"));
  const payments = source.slice(source.indexOf("export const paymentsView"), source.indexOf("// ---------- File centrale des demandes"));
  assert.doesNotMatch(listings, /Demande de mise à la une|d\.pending\.map/);
  assert.doesNotMatch(agencies, /Demandes annonceurs en cours|applicationsPanel/);
  assert.doesNotMatch(payments, /premiumRequestsPanel|Demandes Premium/);
});
