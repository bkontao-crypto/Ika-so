import test from "node:test";
import assert from "node:assert/strict";
import { rowActions } from "../public/js/core/payout-format.js";

const base = {
  id: "req1", status: "APPROVED", methodStatus: "VERIFIED", secondRequired: false,
  test: false, currency: "XOF", operator: "ORANGE_MONEY", providerName: null,
};

test("PayDunya : le mode automatique est fermé par défaut", () => {
  const actions = rowActions(base, { enabled: true, manual: true });
  assert.ok(actions.includes("execute"));
  assert.ok(!actions.includes("providerExecute"));
});

test("PayDunya : automatique uniquement pour Orange Mali XOF réel et interrupteurs ouverts", () => {
  const flags = { enabled: true, provider: true, providerConfigured: true };
  assert.ok(rowActions(base, flags).includes("providerExecute"));
  assert.ok(!rowActions({ ...base, operator: "WAVE" }, flags).includes("providerExecute"));
  assert.ok(!rowActions({ ...base, operator: "MOOV_MONEY" }, flags).includes("providerExecute"));
  assert.ok(!rowActions({ ...base, test: true }, flags).includes("providerExecute"));
  assert.ok(!rowActions({ ...base, currency: "EUR" }, flags).includes("providerExecute"));
});

test("PayDunya : une opération en cours masque les actions manuelles et permet seulement le rapprochement", () => {
  const row = { ...base, providerName: "paydunya", providerCheckable: true, providerStatus: "PENDING" };
  const actions = rowActions(row, { enabled: true, manual: true, provider: true, providerConfigured: true });
  assert.ok(actions.includes("providerCheck"));
  assert.ok(!actions.includes("execute"));
  assert.ok(!actions.includes("providerExecute"));
  assert.ok(!actions.includes("reject"));
  assert.ok(!actions.includes("fail"));
});

test("PayDunya : pas de seconde validation contournée", () => {
  const row = { ...base, secondRequired: true, approvedBy: "staff1" };
  const actions = rowActions(row, { enabled: true, provider: true, providerConfigured: true, superadmin: true, userId: "staff1" });
  assert.ok(!actions.includes("providerExecute"));
});
