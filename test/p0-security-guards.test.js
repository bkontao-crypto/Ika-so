import test from "node:test";
import assert from "node:assert/strict";
import { createPremiumRequests } from "../server/services/premium-requests.js";
import { createStarBadge } from "../server/services/star-badge.js";
import { createAccounts } from "../server/services/accounts.js";
import { createModeration } from "../server/services/moderation.js";

function rank(role) { return ({ USER: 0, MODERATOR: 1, ADMIN: 2, SUPERADMIN: 3 })[role] ?? -1; }

test("Premium : ADMIN habilité peut examiner, mais seuls SUPERADMIN peut décider et traiter les remboursements", async () => {
  const calls = [];
  const accounts = { requireStaff: async (id, minimum) => {
    calls.push({ id, minimum });
    const role = id === "moderator" ? "MODERATOR" : "ADMIN";
    if (rank(role) < rank(minimum)) throw Object.assign(new Error("Rang insuffisant"), { status: 403 });
    return { staff_role: role };
  } };
  const svc = createPremiumRequests({
    db: { query: async () => [], transaction: async (fn) => fn({ query: async () => [] }) },
    accounts, notify: null, superadminSettings: null, moderationAudit: null, payments: {},
  });
  await assert.rejects(() => svc.listForStaff("moderator"), /Rang insuffisant/);
  const queue = await svc.listForStaff("admin");
  assert.deepEqual(queue.requests, []);
  await assert.rejects(() => svc.decide("admin", "req-1", { action: "REJECT", note: "motif" }), /Rang insuffisant/);
  await assert.rejects(() => svc.completeRefundStep("admin", "refund-1", 1), /Rang insuffisant/);
  await assert.rejects(() => svc.historyForAccount("admin", "user-1"), /Rang insuffisant/);
  assert.deepEqual(calls.map((x) => x.minimum), ["ADMIN", "ADMIN", "SUPERADMIN", "SUPERADMIN", "SUPERADMIN"]);
});

test("Premium : un SUPERADMIN accède à la file de traitement", async () => {
  const svc = createPremiumRequests({
    db: { query: async () => [] },
    accounts: { requireStaff: async (_id, minimum) => { assert.equal(minimum, "ADMIN"); return { staff_role: "SUPERADMIN" }; } },
    notify: null, superadminSettings: null, moderationAudit: null, payments: {},
  });
  const result = await svc.listForStaff("super");
  assert.deepEqual(result.requests, []);
});

test("Badge Étoile : la revue exige ADMIN minimum et la permission trust.agency_badge", async () => {
  const asked = [];
  const svc = createStarBadge({
    db: { query: async () => [] },
    accounts: {
      requireStaff: async (id, minimum) => {
        const role = id === "admin" ? "ADMIN" : "MODERATOR";
        if (rank(role) < rank(minimum)) throw new Error("Rang insuffisant");
        return { staff_role: role };
      },
      requirePermission: async (_id, permission) => { asked.push(permission); return {}; },
    },
    superadminSettings: { get: async () => null },
  });
  await assert.rejects(() => svc.listForStaff("moderator"), /Rang insuffisant/);
  assert.deepEqual((await svc.listForStaff("admin")).requests, []);
  await assert.rejects(() => svc.viewDocument("moderator", "r1", "d1"), /Rang insuffisant/);
  await assert.rejects(() => svc.viewDocument("admin", "r1", "d1"), /Pièce introuvable/);
  assert.deepEqual(asked, ["trust.agency_badge", "trust.agency_badge"]);
});

test("Badge Étoile : décision finale, révocation, balayage et réglages exigent SUPERADMIN", async () => {
  const calls = [];
  const svc = createStarBadge({
    db: { query: async () => [] },
    accounts: {
      requireStaff: async (id, minimum) => { calls.push(minimum); if (id === "admin" && minimum === "SUPERADMIN") throw new Error("Réservé au Superadmin"); return {}; },
      requirePermission: async () => ({}),
    },
    superadminSettings: { get: async () => null },
  });
  await assert.rejects(() => svc.settings("admin"), /Réservé au Superadmin/);
  await assert.rejects(() => svc.saveSettings("admin", {}), /Réservé au Superadmin/);
  await assert.rejects(() => svc.decide("admin", "r1", { action: "REJECT", note: "motif" }), /Réservé au Superadmin/);
  await assert.rejects(() => svc.revoke("admin", "r1", { note: "motif" }), /Réservé au Superadmin/);
  await assert.rejects(() => svc.sweep("admin"), /Réservé au Superadmin/);
  assert.deepEqual(calls, ["SUPERADMIN", "SUPERADMIN", "SUPERADMIN", "SUPERADMIN", "SUPERADMIN"]);
});


test("Superadmin historique sans slot : requireStaff et requirePermission refusent l'accès privilégié", async () => {
  const db = {
    query: async (sql, params = []) => {
      if (sql.includes("select * from ika_profiles")) {
        return [{ user_id: params[0], staff_role: "SUPERADMIN", superadmin_slot: null, account_status: "ACTIVE" }];
      }
      return [];
    },
  };
  const accounts = createAccounts({ db, config: {} });
  await assert.rejects(() => accounts.requireStaff("legacy", "SUPERADMIN"), /sans emplacement valide/);
  await assert.rejects(() => accounts.requirePermission("legacy", "owner.stats"), /sans emplacement valide/);
});


test("Répertoire des comptes : accès ADMIN/SUPERADMIN seulement, avant toute lecture des coordonnées", async () => {
  const reads = [];
  const accounts = {
    async requireStaff(userId, minimum) {
      const role = userId === "moderator" ? "MODERATOR" : userId === "admin" ? "ADMIN" : "SUPERADMIN";
      if (rank(role) < rank(minimum)) throw Object.assign(new Error("Rang insuffisant"), { status: 403 });
      return { staff_role: role };
    },
  };
  const service = createModeration({
    db: { async query(sql) { reads.push(sql); return [{ user_id: "member-1", full_name: "Membre", phone: "+22370000000", staff_role: "USER", account_status: "ACTIVE", status_reason: null }]; } },
  }, accounts, {});
  await assert.rejects(() => service.listAccounts("moderator"), /Rang insuffisant/);
  assert.equal(reads.length, 0, "un MODERATOR refusé ne doit déclencher aucune lecture du répertoire");
  const rows = await service.listAccounts("admin");
  assert.equal(rows.length, 1);
  assert.equal(rows[0].phone, "+22370000000");
  assert.equal(reads.length, 1);
});
