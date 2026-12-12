// M-1 : la matrice rôle → permissions est réellement lue depuis ika_role_permissions.
// Test sans base : vérifie l'override, le repli sur le code et le refus par défaut.
import test from "node:test";
import assert from "node:assert/strict";
import {
  ROLE_PERMISSIONS, NON_DELEGABLE, can,
  setRolePermissions, resetRolePermissions, effectiveRolePermissions,
} from "../server/lib/permissions.js";
import { buildMatrix, differsFromCode, loadRolePermissions } from "../server/services/permission-matrix.js";

test("M-1 : sans lecture en base, la matrice du code s'applique", () => {
  resetRolePermissions();
  assert.deepEqual(effectiveRolePermissions("ADMIN"), [...ROLE_PERMISSIONS.ADMIN]);
  assert.equal(can("ADMIN", "moderation.review"), true);
  assert.equal(can("ADMIN", "payments.manage"), false);
});

test("M-1 : une matrice lue en base remplace réellement la matrice du code", () => {
  resetRolePermissions();
  setRolePermissions({ MODERATOR: ["moderation.review"], ADMIN: ["moderation.review", "analytics.read"], SUPERADMIN: [...ROLE_PERMISSIONS.SUPERADMIN] });
  try {
    assert.equal(can("ADMIN", "analytics.read"), true, "droit accordé par la base");
    assert.equal(can("ADMIN", "trust.blacklist"), false, "droit retiré par la base");
    assert.equal(can("MODERATOR", "moderation.restrict"), false, "droit retiré au modérateur");
  } finally { resetRolePermissions(); }
  assert.equal(can("ADMIN", "trust.blacklist"), false, "retour au code : ADMIN n'a pas trust.blacklist (Option A)");
});

test("M-1 : buildMatrix ignore les codes inconnus et les rôles inconnus", () => {
  const m = buildMatrix([
    { role: "ADMIN", permission_code: "moderation.review" },
    { role: "ADMIN", permission_code: "permission.inexistante" },
    { role: "HACKER", permission_code: "moderation.review" },
  ]);
  assert.deepEqual(m.ADMIN, ["moderation.review"]);
  assert.equal(Object.hasOwn(m, "HACKER"), false);
});

test("M-1 : un rôle sans ligne en base conserve la matrice du code", () => {
  const m = buildMatrix([{ role: "ADMIN", permission_code: "moderation.review" }]);
  assert.deepEqual(m.MODERATOR, [...ROLE_PERMISSIONS.MODERATOR]);
  assert.deepEqual(m.SUPERADMIN, [...ROLE_PERMISSIONS.SUPERADMIN]);
});

test("M-1 : les permissions non déléguables restent acquises à SUPERADMIN", () => {
  const m = buildMatrix([{ role: "SUPERADMIN", permission_code: "moderation.review" }]);
  for (const p of NON_DELEGABLE) assert.ok(m.SUPERADMIN.includes(p), `SUPERADMIN garde ${p}`);
});

test("M-1 : une base illisible fait retomber sur la matrice du code (refus par défaut)", async () => {
  resetRolePermissions();
  const db = { query: async () => { throw Object.assign(new Error("relation absente"), { code: "42P01" }); } };
  const r = await loadRolePermissions(db);
  assert.equal(r.applied, false);
  assert.equal(can("ADMIN", "moderation.review"), true, "matrice du code conservée");
  assert.equal(can("USER", "moderation.review"), false, "rôle ordinaire refusé");
});

test("M-1 : une lecture réussie applique la matrice et signale l'écart", async () => {
  resetRolePermissions();
  const db = { query: async () => [{ role: "ADMIN", permission_code: "moderation.review" }] };
  const r = await loadRolePermissions(db);
  try {
    assert.equal(r.applied, true);
    assert.equal(r.changed, true);
    assert.equal(can("ADMIN", "analytics.read"), false, "la base fait foi");
  } finally { resetRolePermissions(); }
});

test("M-1 : differsFromCode est faux quand la base reproduit le code", () => {
  const rows = [];
  for (const [role, perms] of Object.entries(ROLE_PERMISSIONS)) for (const p of perms) rows.push({ role, permission_code: p });
  assert.equal(differsFromCode(buildMatrix(rows)), false);
});
