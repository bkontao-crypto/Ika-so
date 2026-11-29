// Un abonnement Premium actif ouvre la publication payante (décision du propriétaire, 29 nov. 2026), sauf coupure générale. Sans PostgreSQL.
import test from "node:test";
import assert from "node:assert/strict";
import { createPublicationCredits } from "../server/services/publication-credits.js";

const make = ({ moduleOpen = false, enabled = true, premium = false, throws = false } = {}) => {
  const sql = [];
  const db = { async query(text) { sql.push(text); return premium ? [{ "?column?": 1 }] : []; } };
  const monetization = {
    async moduleOpen(userId, module) { if (throws) throw new Error("panne"); assert.equal(module, "PUBLICATION"); return moduleOpen; },
    async config() { return { enabled }; },
  };
  return { sql, credits: createPublicationCredits({ db, monetization }) };
};

test("module PUBLICATION ouvert : la publication payante est ouverte, sans lire le profil", async () => {
  const { credits, sql } = make({ moduleOpen: true });
  assert.equal(await credits.open("u1"), true);
  assert.equal(sql.length, 0);
});

test("module fermé mais abonnement Premium actif : ouverte", async () => {
  const { credits, sql } = make({ moduleOpen: false, premium: true });
  assert.equal(await credits.open("u1"), true);
  assert.match(sql[0], /premium_until > now\(\)/);
});

test("module fermé et pas d'abonnement actif : fermée", async () => {
  assert.equal(await make({ moduleOpen: false, premium: false }).credits.open("u1"), false);
});

test("coupure générale de la monétisation : l'abonnement n'ouvre rien", async () => {
  const { credits, sql } = make({ moduleOpen: false, enabled: false, premium: true });
  assert.equal(await credits.open("u1"), false);
  assert.equal(sql.length, 0);
});

test("toute erreur du Monetization Manager ou de la base : fermée", async () => {
  assert.equal(await make({ throws: true, premium: true }).credits.open("u1"), false);
  const failingDb = { async query() { throw new Error("base indisponible"); } };
  const credits = createPublicationCredits({ db: failingDb, monetization: { async moduleOpen() { return false; }, async config() { return { enabled: true }; } } });
  assert.equal(await credits.open("u1"), false);
  assert.equal(await createPublicationCredits({ db: failingDb, monetization: null }).open("u1"), false);
});
