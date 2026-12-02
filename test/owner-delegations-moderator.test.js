import test from "node:test";
import assert from "node:assert/strict";
import { createOwnerDelegations } from "../server/services/owner-delegations.js";

function setup(roles, delegations = {}) {
  const db = {
    async query(sql, params = []) {
      if (sql.includes("select module from ika_owner_delegations")) {
        return (delegations[params[0]] ?? []).map((module) => ({ module }));
      }
      if (sql.includes("select 1 from ika_owner_delegations")) {
        return (delegations[params[0]] ?? []).includes(params[1]) ? [{}] : [];
      }
      return [];
    },
  };
  const accounts = {
    async requireStaff(userId) {
      const staff_role = roles[userId];
      if (!staff_role) throw new Error("Compte de test inconnu");
      return { staff_role };
    },
  };
  return createOwnerDelegations({ db, accounts });
}

test("MODERATOR : accès au module de modération et aucun autre module Owner", async () => {
  const service = setup({ modo: "MODERATOR" });
  assert.deepEqual(await service.accessFor("modo"), {
    role: "MODERATOR", all: false, modules: ["moderation"],
  });
  assert.equal(await service.canAccess("modo", "moderation"), true);
  assert.equal(await service.canAccess("modo", "users"), false);
  assert.equal(await service.canAccess("modo", "payments"), false);\n  assert.equal(await service.gate("modo", "moderation"), true);\n  assert.equal(await service.gate("modo", "trust"), false);\n  assert.equal(await service.gate("modo", "payments"), false);
  assert.equal(await service.canAccess("modo", "settings"), false);
});

test("ADMIN : conserve uniquement les modules explicitement délégués", async () => {
  const service = setup({ admin: "ADMIN" }, { admin: ["moderation"] });
  assert.deepEqual(await service.accessFor("admin"), {
    role: "ADMIN", all: false, modules: ["moderation"],
  });
  assert.equal(await service.canAccess("admin", "moderation"), true);
  assert.equal(await service.canAccess("admin", "users"), false);\n  assert.equal(await service.gate("admin", "moderation"), true);\n  assert.equal(await service.gate("admin", "payments"), false);
});

test("SUPERADMIN : conserve l'accès global", async () => {
  const service = setup({ super: "SUPERADMIN" });
  const access = await service.accessFor("super");
  assert.equal(access.role, "SUPERADMIN");
  assert.equal(access.all, true);
  assert.ok(access.modules.includes("moderation"));
  assert.equal(await service.canAccess("super", "payments"), true);\n  assert.equal(await service.gate("super", "payments"), true);
});
