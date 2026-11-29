// Apporteurs d'affaires (Phase 4) : règles pures — réglages, priorité du premier apporteur, transitions des commissions, codes.
import test from "node:test";
import assert from "node:assert/strict";
import { COMMISSION_TRANSITIONS, DEFAULT_RULES, canMoveCommission, decidePriority, isCode, makeCode, normalizeSettings } from "../server/lib/referral.js";

test("réglages : 90 jours par défaut, valeurs hors bornes ignorées", () => {
  assert.deepEqual(normalizeSettings(null), { attributionDays: 90, rulesVersion: 1, rulesText: DEFAULT_RULES });
  assert.equal(normalizeSettings({ attributionDays: 30 }).attributionDays, 30);
  for (const d of [0, -5, 731, 2.5, "90"]) assert.equal(normalizeSettings({ attributionDays: d }).attributionDays, 90);
  assert.equal(normalizeSettings({ rulesText: "court" }).rulesText, DEFAULT_RULES);
});

test("priorité : le premier apporteur encore valable l'emporte, de façon déterministe", () => {
  const now = new Date("2026-12-01T00:00:00Z");
  const a = { id: "a", partnerId: "P1", status: "ACTIVE", createdAt: "2026-11-01T00:00:00Z", expiresAt: "2027-01-30T00:00:00Z" };
  const b = { id: "b", partnerId: "P2", status: "ACTIVE", createdAt: "2026-11-01T00:00:00Z", expiresAt: "2027-01-30T00:00:00Z" };
  assert.deepEqual(decidePriority([], "P1", now), { decision: "ACTIVE", holder: null });
  assert.equal(decidePriority([a], "P2", now).decision, "REJECTED");
  assert.equal(decidePriority([a], "P1", now).decision, "SAME");
  assert.equal(decidePriority([b, a], "P3", now).holder.id, "a", "même date : ordre par identifiant, jamais au hasard");
  assert.equal(decidePriority([{ ...a, expiresAt: "2026-11-30T00:00:00Z" }], "P2", now).decision, "ACTIVE", "attribution expirée : le prospect est libre");
  assert.equal(decidePriority([{ ...a, status: "REJECTED" }], "P2", now).decision, "ACTIVE");
});

test("commissions : validation par l'équipe, aucun saut interdit", () => {
  assert.ok(canMoveCommission("PENDING", "VALIDATED"));
  assert.ok(canMoveCommission("VALIDATED", "BLOCKED"), "fraude découverte avant paiement");
  assert.ok(canMoveCommission("REJECTED", "PENDING"), "contestation acceptée");
  assert.ok(!canMoveCommission("VALIDATED", "REJECTED"));
  assert.ok(!canMoveCommission("REJECTED", "VALIDATED"), "une commission refusée repasse d'abord à l'étude");
  assert.ok(!canMoveCommission("PENDING", "PAID"), "aucun paiement en Phase 4");
  assert.ok(!Object.values(COMMISSION_TRANSITIONS).flat().includes("PAID"));
});

test("codes de parrainage : 8 caractères lisibles", () => {
  const c = makeCode();
  assert.match(c, /^[A-HJ-NP-Z2-9]{8}$/);
  assert.ok(isCode(c));
  for (const bad of ["abc", "ABC-123", "", null, "A".repeat(13)]) assert.equal(isCode(bad), false);
});
