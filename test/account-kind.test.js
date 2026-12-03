import test from "node:test";
import assert from "node:assert/strict";
import { normalizeAccountIdentity, MARKETPLACE_ROLES, MARKETPLACE_ROLE_LABELS } from "../server/lib/account-kind.js";

test("TASK-019 : les particuliers ont des rôles de recherche ou de propriétaire", () => {
  for (const role of MARKETPLACE_ROLES.INDIVIDUAL) {
    assert.deepEqual(normalizeAccountIdentity("INDIVIDUAL", role), { accountKind: "INDIVIDUAL", marketplaceRole: role });
  }
});

test("TASK-019 : les professionnels ont des rôles agence, agent ou démarcheur", () => {
  for (const role of MARKETPLACE_ROLES.PROFESSIONAL) {
    assert.deepEqual(normalizeAccountIdentity("PROFESSIONAL", role), { accountKind: "PROFESSIONAL", marketplaceRole: role });
  }
});

test("TASK-019 : une combinaison incohérente est ramenée au rôle par défaut du type", () => {
  assert.deepEqual(normalizeAccountIdentity("INDIVIDUAL", "AGENCY"), { accountKind: "INDIVIDUAL", marketplaceRole: "BUYER" });
  assert.deepEqual(normalizeAccountIdentity("PROFESSIONAL", "OWNER"), { accountKind: "PROFESSIONAL", marketplaceRole: "AGENT" });
  assert.deepEqual(normalizeAccountIdentity("INVALID", "AGENCY"), { accountKind: "INDIVIDUAL", marketplaceRole: "BUYER" });
});

test("TASK-019 : les six libellés sont définis sans toucher aux rôles de sécurité", () => {
  assert.deepEqual(Object.keys(MARKETPLACE_ROLE_LABELS), ["BUYER", "TENANT", "OWNER", "AGENCY", "AGENT", "BROKER"]);
});
