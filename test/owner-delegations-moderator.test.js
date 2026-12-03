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
    async requireStaff(userId, minimum = "MODERATOR") {
      const staff_role = roles[userId];
      if (!staff_role) throw new Error("Compte de test inconnu");
      const rank = { USER: 0, MODERATOR: 1, ADMIN: 2, SUPERADMIN: 3 };
      if ((rank[staff_role] ?? -1) < (rank[minimum] ?? 99)) {
        const error = new Error("Accès réservé au personnel autorisé.");
        error.status = 403;
        throw error;
      }
      return { staff_role };
    },
  };
  return createOwnerDelegations({ db, accounts });
}

test("MODERATOR : aucun accès au shell Owner Center, mais conserve la garde de modération", async () => {
  const service = setup({ modo: "MODERATOR" });
  await assert.rejects(service.accessFor("modo"), (error) => error.status === 403);
  assert.equal(await service.canAccess("modo", "moderation"), true);
  assert.equal(await service.canAccess("modo", "users"), false);
  assert.equal(await service.canAccess("modo", "payments"), false);
  assert.equal(await service.gate("modo", "moderation"), true);
  assert.equal(await service.gate("modo", "trust"), false);
  assert.equal(await service.gate("modo", "payments"), false);
  assert.equal(await service.canAccess("modo", "settings"), false);
});

test("ADMIN : conserve uniquement les modules explicitement délégués", async () => {
  const service = setup({ admin: "ADMIN" }, { admin: ["moderation"] });
  assert.deepEqual(await service.accessFor("admin"), {
    role: "ADMIN", all: false, modules: ["moderation"],
  });
  assert.equal(await service.canAccess("admin", "moderation"), true);
  assert.equal(await service.canAccess("admin", "users"), false);
  assert.equal(await service.gate("admin", "moderation"), true);
  assert.equal(await service.gate("admin", "payments"), false);
});

test("SUPERADMIN : conserve l'accès global", async () => {
  const service = setup({ super: "SUPERADMIN" });
  const access = await service.accessFor("super");
  assert.equal(access.role, "SUPERADMIN");
  assert.equal(access.all, true);
  assert.ok(access.modules.includes("moderation"));
  assert.equal(await service.canAccess("super", "payments"), true);
  assert.equal(await service.gate("super", "payments"), true);
});
