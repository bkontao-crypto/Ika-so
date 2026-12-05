import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { toCard, LISTING_COLUMNS, listingColumns } from "../server/services/cards.js";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const account = read("public/js/pages/account.js");

const row = (archived_mode) => ({
  id: "listing-1",
  owner_id: "owner-1",
  title: "Maison test",
  category: "Maison",
  transaction_type: "Vente",
  price: 1000000,
  status: "ARCHIVED",
  archived_mode,
});

test("la sélection des annonces transporte archived_mode, avec ou sans alias SQL", () => {
  assert.match(LISTING_COLUMNS, /archived_mode/);
  assert.match(listingColumns("l"), /l\.archived_mode/);
});

test("la carte annonce expose le mode AUTO et conserve le mode MANUAL", () => {
  assert.equal(toCard(row("AUTO")).archivedMode, "AUTO");
  assert.equal(toCard(row("MANUAL")).archivedMode, "MANUAL");
  assert.equal(toCard(row(null)).archivedMode, null);
});

test("Mes annonces distingue uniquement l'archivage automatique", () => {
  assert.match(account, /item\.status === "ARCHIVED" && item\.archivedMode === "AUTO" \? "Archivée automatiquement"/);
  assert.match(account, /: STATUS_LABEL\[item\.status\] \?\? item\.status/);
  assert.match(account, /expired \? "Expirée" : statusLabel/);
});
