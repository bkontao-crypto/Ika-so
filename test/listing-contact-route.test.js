// Régression : le bouton Appeler / WhatsApp d'une fiche annonce renvoyait 500 (méthode listings.get inexistante).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createListings } from "../server/services/listings.js";

test("les routes d'annonces n'appellent que des méthodes existantes du service listings", () => {
  const routes = readFileSync(new URL("../server/routes/index.js", import.meta.url), "utf8");
  const service = readFileSync(new URL("../server/services/listings.js", import.meta.url), "utf8");
  const used = [...routes.matchAll(/\blistings\.([a-zA-Z]+)\(/g)].map((m) => m[1]);
  for (const name of new Set(used)) assert.match(service, new RegExp(`\\b${name}\\(`), `listings.${name} n'existe pas`);
});

test("ownerOf renvoie le propriétaire ou null", async () => {
  const db = { async query(_sql, [id]) { return id === "l1" ? [{ owner_id: "u1" }] : []; } };
  const svc = createListings({ db, accounts: {}, config: {} });
  assert.equal(await svc.ownerOf("l1"), "u1");
  assert.equal(await svc.ownerOf("zz"), null);
});
