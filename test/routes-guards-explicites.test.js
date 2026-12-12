// F-2 (audit) : verrouille la correction « gardes explicites sur la ligne de route ».
//
// Les routeurs concernés appelaient `requireUser(req)` dans le corps du handler, ce qui
// rendait la protection invisible sur la déclaration `router.post(...)`. La correction
// ajoute `requireAuth(requireUser)` comme middleware de route. Ce test échoue si une
// route protégée perd cette garde, ou si une route publique par conception en reçoit une
// par erreur.
//
// Contrôle statique : lecture du source, aucune base, aucun serveur.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (name) => readFileSync(new URL(`../server/routes/${name}`, import.meta.url), "utf8");

// Routeurs dont toutes les routes exigent une session.
const FULLY_GUARDED = [
  "economy-payouts.js",
  "economy-wallets.js",
  "economy-journal.js",
  "economy-split.js",
  "transactions.js",
  "visits.js",
  "contact-central.js",
];

// Routes MFA qui doivent rester accessibles avec une session « en attente » (avant `req.user`).
const MFA_PUBLIC = ["/pending", "/send-code", "/login", "/cancel"];

const routeLines = (source) => source.split("\n").filter((l) => /^\s*router\.(get|post|put|patch|delete)\(/.test(l));

test("chaque routeur protégé importe et utilise requireAuth", () => {
  const problems = [];
  for (const file of FULLY_GUARDED) {
    const src = read(file);
    if (!/import\s*\{\s*requireAuth\s*\}\s*from\s*"\.\/guards\.js"/.test(src)) problems.push(`${file} : import de requireAuth absent`);
    if (!/const auth = requireAuth\(requireUser\)/.test(src)) problems.push(`${file} : middleware auth non construit`);
  }
  assert.deepEqual(problems, [], problems.join("\n"));
});

test("chaque route des routeurs protégés porte la garde sur sa ligne de déclaration", () => {
  const problems = [];
  for (const file of FULLY_GUARDED) {
    for (const line of routeLines(read(file))) {
      if (!/\bauth\b/.test(line)) problems.push(`${file} : ${line.trim().slice(0, 90)}`);
    }
  }
  assert.deepEqual(problems, [], `routes sans garde explicite :\n${problems.join("\n")}`);
});

test("MFA : les routes de session en attente restent sans garde, les autres l'exigent", () => {
  const src = read("mfa.js");
  const problems = [];
  for (const line of routeLines(src)) {
    const path = /router\.\w+\("([^"]+)"/.exec(line)?.[1] ?? "";
    const guarded = /\bauth\b/.test(line);
    if (MFA_PUBLIC.includes(path) && guarded) problems.push(`${path} ne doit pas exiger req.user (session en attente)`);
    if (!MFA_PUBLIC.includes(path) && !guarded) problems.push(`${path} doit porter la garde auth`);
  }
  assert.deepEqual(problems, [], problems.join("\n"));
});

test("expirations : POST /listings/:id/outcome reste sans garde de route (passage au gestionnaire existant)", () => {
  const src = read("expirations.js");
  const line = routeLines(src).find((l) => l.includes('"/listings/:id/outcome"'));
  assert.ok(line, "route POST /listings/:id/outcome introuvable");
  assert.ok(!/\bauth\b/.test(line), "cette route doit laisser passer les issues non traitées (next())");
  // Les autres routes du routeur, elles, sont gardées.
  const others = routeLines(src).filter((l) => !l.includes('"/listings/:id/outcome"'));
  const unguarded = others.filter((l) => !/\bauth\b/.test(l));
  assert.deepEqual(unguarded, [], `routes sans garde :\n${unguarded.join("\n")}`);
});

test("requireAuth transmet l'erreur d'authentification à Express au lieu de la laisser remonter", async () => {
  const { requireAuth } = await import("../server/routes/guards.js");
  const boom = new Error("Connexion requise.");
  const requireUser = () => { throw boom; };
  const middleware = requireAuth(requireUser);
  let passed = null;
  middleware({}, {}, (error) => { passed = error; });
  assert.equal(passed, boom, "l'erreur doit être passée à next(error)");
});

test("requireAuth laisse passer une requête authentifiée", async () => {
  const { requireAuth } = await import("../server/routes/guards.js");
  const middleware = requireAuth((req) => req.user.id);
  let called = false;
  middleware({ user: { id: "u-1" } }, {}, () => { called = true; });
  assert.equal(called, true);
});
