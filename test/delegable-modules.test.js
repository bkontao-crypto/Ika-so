import test from "node:test";
import assert from "node:assert/strict";
import { DELEGABLE_MODULES } from "../server/services/owner-delegations.js";

// DEC-003 (19 novembre 2026) + EXEC-001 (3 décembre 2026) : modules Owner Center conservés ; `alerts` et `rules` ajoutés comme modules staff hors Owner Center.
const DECIDEE = ["dashboard", "overview", "activity", "charts", "trends", "regions", "report", "report.pdf", "premium-funnel", "subscriptions", "monitoring", "health", "agencies", "crm", "pipeline", "visits", "complaints", "incidents", "marketing", "campaigns", "partners", "imports", "duplicates", "moderation", "alerts", "reviews", "trust", "users", "payments", "rules"];

test("DEC-003 : les modules délégables sont exactement ceux décidés par le propriétaire", () => {
  assert.deepEqual([...DELEGABLE_MODULES].sort(), [...DECIDEE].sort());
});
test("DEC-003 : aucun module réservé au Superadmin n'est délégable", () => {
  for (const m of ["backup", "backups", "restores", "offers", "settings", "logo", "legal", "seo", "ai", "security-log", "countries", "delegations"]) assert.ok(!DELEGABLE_MODULES.has(m), m);
});
