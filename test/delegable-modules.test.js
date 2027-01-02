import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DELEGABLE_MODULES, SCREEN_MODULE } from "../server/services/owner-delegations.js";

// DEC-003 (19 novembre 2026) + EXEC-001 (3 décembre 2026) : modules Owner Center conservés ; `alerts` et `rules` ajoutés comme modules staff hors Owner Center.
// 11 décembre 2026 (P1-c / P2-g) : `transactions` devient un module à part entière (il était rattaché à `trust`,
// si bien que déléguer « Confiance » ouvrait les dossiers financiers) ; `imports` et `duplicates` sont retirés
// car aucune route /staff/* ne les sert — un module délégable sans route est une promesse vide.
const DECIDEE = ["dashboard", "overview", "activity", "charts", "trends", "regions", "report", "report.pdf", "premium-funnel", "subscriptions", "monitoring", "health", "agencies", "crm", "pipeline", "visits", "complaints", "incidents", "marketing", "campaigns", "partners", "moderation", "alerts", "reviews", "trust", "transactions", "users", "payments", "rules"];

test("DEC-003 : les modules délégables sont exactement ceux décidés par le propriétaire", () => {
  assert.deepEqual([...DELEGABLE_MODULES].sort(), [...DECIDEE].sort());
});
test("DEC-003 : aucun module réservé au Superadmin n'est délégable", () => {
  for (const m of ["backup", "backups", "restores", "offers", "settings", "logo", "legal", "seo", "ai", "security-log", "countries", "delegations"]) assert.ok(!DELEGABLE_MODULES.has(m), m);
});

// P1-c : `transactions` ne doit plus être rattaché à `trust`. Déléguer « Confiance » ne doit pas
// ouvrir les dossiers de transactions, et l'écran « Dossiers de transactions » doit suivre son propre module.
test("P1-c : transactions est un module distinct de trust", () => {
  assert.ok(DELEGABLE_MODULES.has("transactions"), "transactions doit être délégable à part entière");
  assert.equal(SCREEN_MODULE.transactions, "transactions", "l'écran transactions ne doit plus pointer sur trust");
  assert.notEqual(SCREEN_MODULE.transactions, SCREEN_MODULE.trust);
});

// P2-g : un module délégable sans aucune route gardée par ce module n'ouvre rien.
// On lit les routes réellement déclarées et on vérifie que chaque module y apparaît.
test("P2-g : chaque module délégable est gardé par au moins une route", () => {
  // Les routes gardées vivent dans routes/index.js et dans les routeurs dédiés (transactions).
  const sources = ["../server/routes/index.js", "../server/routes/transactions.js"]
    .map((p) => readFileSync(new URL(p, import.meta.url), "utf8")).join("\n");
  // Une garde peut citer un module ou une liste « l'un d'eux suffit ».
  const guarded = new Set([...sources.matchAll(/requireOwner(?:Module|Gate)\(req,\s*(\[[^\]]*\]|"[^"]+")\)/g)]
    .flatMap((m) => [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1])));
  // `transactions` est gardé par canAccess("transactions") dans son routeur dédié.
  if (/canAccess\(userId,\s*"transactions"\)/.test(sources)) guarded.add("transactions");
  for (const m of DELEGABLE_MODULES) assert.ok(guarded.has(m), `module délégable sans route : ${m}`);
});
test("P2-g : imports et duplicates ne sont plus délégables", () => {
  assert.ok(!DELEGABLE_MODULES.has("imports"));
  assert.ok(!DELEGABLE_MODULES.has("duplicates"));
});
