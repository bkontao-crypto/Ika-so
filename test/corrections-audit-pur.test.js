// Corrections de l'audit d'audience : règles pures (choix conservé, chemins, doublons, durée sous accord, commande de purge).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { acceptAllIfNoChoice, readConsent, saveConsent } from "../public/js/core/consent.js";
import { PAGE_ID_PREFIXES, PAGE_PATHS, buildEvent, createDedupe, normalizePagePath } from "../server/lib/analytics-events.js";

const NOW = Date.parse("2026-11-28T12:00:00Z");
const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };
const ALL = ["preferences", "statistiques", "cartes", "marketing"];

test("« Continuer » conserve un choix valide (refus total ou partiel) et n'accepte tout que sans choix", () => {
  for (const chosen of [[], ["cartes"]]) {
    const storage = memory();
    saveConsent(chosen, { storage, now: NOW });
    assert.deepEqual(acceptAllIfNoChoice({ storage, now: NOW + 1000 }).accepted, chosen);
    assert.deepEqual(readConsent({ storage, now: NOW + 1000 }).accepted, chosen);
  }
  const empty = memory();
  assert.deepEqual(acceptAllIfNoChoice({ storage: empty, now: NOW }).accepted, ALL);
  const old = memory();
  saveConsent([], { storage: old, now: NOW });
  assert.deepEqual(acceptAllIfNoChoice({ storage: old, now: NOW + 200 * 86_400_000 }).accepted, ALL, "un choix expiré n'est plus un choix");
  const login = readFileSync(new URL("../public/js/pages/login.js", import.meta.url), "utf8");
  assert.equal(login.match(/acceptAllIfNoChoice\(\)/g).length, 1, "un seul parcours de consentement partagé, sans seconde acceptation");
  assert.doesNotMatch(login, /acceptAllConsent/);
});

test("chemins : identifiants remplacés, inconnus regroupés, toutes les pages de l'application couvertes", () => {
  assert.equal(normalizePagePath("/annonce/lst_secret?x=1#y"), "/annonce/:id");
  assert.equal(normalizePagePath("/boite/thr_123"), "/boite/:id");
  assert.equal(normalizePagePath("/annonceur/usr_1"), "/annonceur/:id");
  assert.equal(normalizePagePath("/annonce/a/b"), "/autre");
  assert.equal(normalizePagePath("/inconnu/usr_1"), "/autre");
  assert.equal(normalizePagePath("/profil"), "/profil");
  assert.equal(buildEvent("page_view", { pagePath: "/modifier/abc" }, { eventId: "e" }).page_path, "/modifier/:id");
  const app = readFileSync(new URL("../public/js/app.js", import.meta.url), "utf8");
  const routes = [...app.matchAll(/^\s*\[\/\^(.+?)\$\/, "/gm)].map((m) => m[1].replaceAll("\\/", "/"));
  assert.ok(routes.length >= 30, `routes lues : ${routes.length}`);
  for (const r of routes) {
    if (r.endsWith("/([^/]+)")) assert.ok(PAGE_ID_PREFIXES.includes(r.split("/")[1]), r);
    else assert.ok(PAGE_PATHS.includes(r || "/"), r);
  }
});

test("doublons : même clé ignorée dans la fenêtre seulement, mémoire bornée", () => {
  let t = 0;
  const repeat = createDedupe({ windowMs: 100, max: 2, clock: () => t });
  assert.equal(repeat("a"), false);
  assert.equal(repeat("a"), true);
  assert.equal(repeat("b"), false);
  t = 101;
  assert.equal(repeat("a"), false);
  assert.equal(repeat("c"), false);
});

test("durée de consultation : le navigateur applique le choix « Statistiques » avant d'envoyer", () => {
  const code = readFileSync(new URL("../public/js/core/analytics.js", import.meta.url), "utf8");
  assert.match(code.slice(code.indexOf("export function watchDwell")), /if \(!hasConsent\("statistiques"\)\) return;[\s\S]*\/dwell/);
});

test("purge : durée obligatoire et suppression refusée sans confirmation", () => {
  const script = fileURLToPath(new URL("../scripts/purge-analytics.mjs", import.meta.url));
  for (const args of [[], ["--mois=0"], ["--mois=abc"], ["--mois=12", "--apply"], ["--mois=12", "--confirm=PURGER"], ["--mois=12", "--autre"]]) {
    assert.equal(spawnSync(process.execPath, [script, ...args], { env: {} }).status, 2, args.join(" "));
  }
});
