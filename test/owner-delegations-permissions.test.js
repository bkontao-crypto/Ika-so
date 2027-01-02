import test from "node:test";
import assert from "node:assert/strict";
import { createOwnerDelegations, DELEGABLE_MODULES, SCREEN_MODULE } from "../server/services/owner-delegations.js";
import { MODULE_PERMISSIONS, NON_DELEGABLE } from "../server/lib/permissions.js";
import { readFile } from "node:fs/promises";

const service = (modules) => createOwnerDelegations({
  db: { async query(sql) { return sql.includes("select module") ? modules.map((module) => ({ module })) : []; } },
  accounts: { async requireStaff() { return { staff_role: "ADMIN" }; } },
});

test("chaque module délégué confère réellement ses permissions (import présent)", async () => {
  for (const module of DELEGABLE_MODULES) {
    const got = await service([module]).delegatedPermissions("a");
    assert.deepEqual([...got].sort(), [...new Set(MODULE_PERMISSIONS[module] ?? [])].sort(), module);
    for (const p of got) assert.ok(!NON_DELEGABLE.includes(p), `${module} ne doit pas conférer ${p}`);
  }
});

test("« Tableau de bord » seul ouvre la vue générale", async () => {
  assert.deepEqual(await service(["dashboard"]).screensFor("a"), ["overview"]);
});

test("les écrans exigeant le Superadmin ne sont pas délégués", () => {
  assert.equal(SCREEN_MODULE.subscriptions, undefined);
  assert.equal(SCREEN_MODULE["star-settings"], undefined);
});

test("chaque écran délégable a sa case dans « Délégations de modules »", async () => {
  const ui = await readFile(new URL("../public/js/owner/v-modules.js", import.meta.url), "utf8");
  const block = ui.slice(ui.indexOf("const DELEG_GROUPS"), ui.indexOf("export const delegationsView"));
  for (const module of new Set(Object.values(SCREEN_MODULE))) assert.ok(block.includes(`["${module}",`), module);
});

test("aucun module ne confère « contenu.gerer » : octroi individuel obligatoire", async () => {
  const got = await service([...DELEGABLE_MODULES]).delegatedPermissions("a");
  assert.ok(!got.has("contenu.gerer"));
});

test("« Paiements » affiche les remboursements Premium à suivre", async () => {
  const ui = await readFile(new URL("../public/js/owner/v-modules.js", import.meta.url), "utf8");
  const view = ui.slice(ui.indexOf("export const paymentsView"), ui.indexOf("// ---------- ", ui.indexOf("export const paymentsView") + 10));
  assert.match(view, /refundSteps\(f, reload\)/);
});
