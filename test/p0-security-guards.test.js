import test from "node:test";
import assert from "node:assert/strict";
import { createPremiumRequests } from "../server/services/premium-requests.js";
import { createStarBadge } from "../server/services/star-badge.js";

function rank(role) { return ({ USER: 0, MODERATOR: 1, ADMIN: 2, SUPERADMIN: 3 })[role] ?? -1; }

test("Premium : toutes les opérations staff refusent MODERATOR et ADMIN, même si la route Owner est atteinte", async () => {
  const calls = [];
  const accounts = { requireStaff: async (_id, minimum) => {
    calls.push(minimum);
    if (rank("ADMIN") < rank(minimum)) throw Object.assign(new Error("Réservé au Superadmin"), { status: 403 });
    return { staff_role: "ADMIN" };
  } };
  const svc = createPremiumRequests({
    db: { query: async () => [], transaction: async (fn) => fn({ query: async () => [] }) },
    accounts, notify: null, superadminSettings: null, moderationAudit: null, payments: {},
  });
  await assert.rejects(() => svc.listForStaff("admin"), /Réservé au Superadmin/);
  await assert.rejects(() => svc.decide("admin", "req-1", { action: "REJECT", note: "motif" }), /Réservé au Superadmin/);
  assert.deepEqual(calls, ["SUPERADMIN", "SUPERADMIN"]);
});

test("Premium : un SUPERADMIN accède à la file de traitement", async () => {
  const svc = createPremiumRequests({
    db: { query: async () => [] },
    accounts: { requireStaff: async (_id, minimum) => { assert.equal(minimum, "SUPERADMIN"); return { staff_role: "SUPERADMIN" }; } },
    notify: null, superadminSettings: null, moderationAudit: null, payments: {},
  });
  const result = await svc.listForStaff("super");
  assert.deepEqual(result.requests, []);
});

test("Badge Étoile : revue et pièces exigent la permission trust.agency_badge", async () => {
  const asked = [];
  const svc = createStarBadge({
    db: { query: async () => [] },
    accounts: {
      requireStaff: async (_id, minimum) => { if (minimum === "SUPERADMIN") throw new Error("Réservé au Superadmin"); assert.equal(minimum, "ADMIN"); return {}; },
      requirePermission: async (_id, permission) => { asked.push(permission); throw new Error("Permission refusée"); },
    },
    superadminSettings: { get: async () => null },
  });
  await assert.rejects(() => svc.listForStaff("moderator"), /Permission refusée/);
  await assert.rejects(() => svc.viewDocument("moderator", "r1", "d1"), /Permission refusée/);
  assert.deepEqual(asked, ["trust.agency_badge", "trust.agency_badge"]);
});

test("Badge Étoile : décision finale, révocation, balayage et réglages exigent SUPERADMIN", async () => {
  const calls = [];
  const svc = createStarBadge({
    db: { query: async () => [] },
    accounts: {
      requireStaff: async (_id, minimum) => { calls.push(minimum); if (minimum !== "SUPERADMIN") throw new Error("Niveau inattendu"); return {}; },
      requirePermission: async () => ({}),
    },
    superadminSettings: { get: async () => null },
  });
  await assert.rejects(() => svc.settings("admin"), /Réservé au Superadmin/);
  await assert.rejects(() => svc.decide("admin", "r1", { action: "REJECT", note: "motif" }), /Réservé au Superadmin/);
  await assert.rejects(() => svc.revoke("admin", "r1", { note: "motif" }), /Réservé au Superadmin/);
  await assert.rejects(() => svc.sweep("admin"), /Réservé au Superadmin/);
  assert.deepEqual(calls, ["SUPERADMIN", "SUPERADMIN", "SUPERADMIN", "SUPERADMIN"]);
});
