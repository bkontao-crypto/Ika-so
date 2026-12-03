import test from "node:test";
import assert from "node:assert/strict";
import { AGENCY_ROLE, isAgencyVerified, resolveCategories } from "../server/lib/account-category.js";

test("Option C : la catégorie Agence exige le rôle, la demande approuvée et le justificatif accepté", () => {
  const base = { accountType: "AGENCY", displayRole: AGENCY_ROLE, agencyApproved: true, agencyVerified: true };
  assert.equal(isAgencyVerified(base), true);
  assert.deepEqual(resolveCategories(base), ["AGENCY"]);
  assert.equal(isAgencyVerified({ ...base, agencyApproved: false }), false);
  assert.equal(isAgencyVerified({ ...base, agencyVerified: false }), false);
  assert.equal(isAgencyVerified({ ...base, displayRole: "Propriétaire direct" }), false);
  assert.ok(!resolveCategories({ ...base, agencyApproved: false }).includes("AGENCY"));
  assert.ok(!resolveCategories({ ...base, agencyVerified: false }).includes("AGENCY"));
});

test("un compte Agence non vérifié conserve sa catégorie annonceur si sa demande annonceur est approuvée", () => {
  assert.deepEqual(resolveCategories({
    displayRole: AGENCY_ROLE,
    advertiser: true,
    agencyApproved: true,
    agencyVerified: false,
  }), ["ADVERTISER"]);
});
