import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

register("./helpers/express-resolver.mjs", import.meta.url);
const { buildRoutes } = await import("../server/routes/index.js");
const { createAgencySubscriptions } = await import("../server/services/agency-subscriptions.js");
const { createImports } = await import("../server/services/imports.js");
const { resolveCategories } = await import("../server/lib/account-category.js");

function setup() {
  const states = {
    declared: { accountType: "AGENCY", displayRole: "Agence immobilière" },
    approvedOnly: { accountType: "AGENCY", displayRole: "Agence immobilière", advertiser: true, agencyApproved: true },
    proofOnly: { accountType: "AGENCY", displayRole: "Agence immobilière", agencyVerified: true },
    verified: { accountType: "AGENCY", displayRole: "Agence immobilière", advertiser: true, agencyApproved: true, agencyVerified: true },
  };
  const monetization = {
    async categoriesOf(userId) { return resolveCategories(states[userId] ?? {}); },
    async check() { return { allowed: false }; },
  };
  const db = { async query() { return []; } };
  const agencySubscriptions = createAgencySubscriptions({
    db,
    accounts: {},
    monetization,
    orders: {},
    moderationAudit: {},
  });
  const accounts = { async assertCanPublishListing() { return { display_role: "Agence immobilière", phone_verified_at: new Date(), full_name: "Agence Test" }; } };
  const imports = createImports({ db }, accounts, { async create() { return { similarCount: 0 }; } }, () => monetization);
  const services = new Proxy({ agencySubscriptions, imports }, { get(target, key) { return target[key]; } });
  const router = buildRoutes({
    services, config: {}, limiter: { hit() {} },
    logger: { info() {}, warn() {}, error() {} }, counters: {},
    requireUser(req) {
      if (!req.user?.id) throw Object.assign(new Error("Connexion requise."), { status: 401 });
      return req.user.id;
    },
    setSession() {}, clearSession() {},
  });
  return router;
}

test("HTTP P0-05 : les formules agence restent fermées jusqu'à approbation + RCCM accepté", async () => {
  const router = setup();
  for (const userId of ["declared", "approvedOnly", "proofOnly"]) {
    const out = await router.call("GET", "/me/agency-plans", {
      user: { id: userId }, body: {}, query: {}, headers: {},
    });
    assert.equal(out.error?.status ?? out.status, 403, userId);
  }
  const verified = await router.call("GET", "/me/agency-plans", {
    user: { id: "verified" }, body: {}, query: {}, headers: {},
  });
  assert.equal(verified.error?.status ?? verified.status, 200);
  assert.deepEqual(verified.body, []);

  const importStatus = await router.call("GET", "/me/import/statut", {
    user: { id: "approvedOnly" }, body: {}, query: {}, headers: {},
  });
  assert.equal(importStatus.error?.status ?? importStatus.status, 200);
  assert.equal(importStatus.body.canImport, false);
  const importAttempt = await router.call("POST", "/me/import", {
    user: { id: "approvedOnly" }, body: { csv: "titre;type;transaction;quartier;prix\\nMaison;Maison;Vente;ACI 2000;45000000", dryRun: true }, query: {}, headers: {},
  });
  assert.equal(importAttempt.error?.status ?? importAttempt.status, 403, "l’import professionnel est bloqué sans AGENCY");
});
