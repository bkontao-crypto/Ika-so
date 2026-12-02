import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

register("./helpers/express-resolver.mjs", import.meta.url);
const { buildRoutes } = await import("../server/routes/index.js");
const { createAgencySubscriptions } = await import("../server/services/agency-subscriptions.js");
const { resolveCategories } = await import("../server/lib/account-category.js");

function setup() {
  const states = {
    declared: { displayRole: "Agence immobilière" },
    approvedOnly: { displayRole: "Agence immobilière", advertiser: true, agencyApproved: true },
    proofOnly: { displayRole: "Agence immobilière", agencyVerified: true },
    verified: { displayRole: "Agence immobilière", advertiser: true, agencyApproved: true, agencyVerified: true },
  };
  const monetization = {
    async categoriesOf(userId) { return resolveCategories(states[userId] ?? {}); },
    async check() { return { allowed: false }; },
  };
  const agencySubscriptions = createAgencySubscriptions({
    db: { async query() { return []; } },
    accounts: {},
    monetization,
    orders: {},
    moderationAudit: {},
  });
  const services = new Proxy({ agencySubscriptions }, { get(target, key) { return target[key]; } });
  const router = buildRoutes({
    services, config: {}, limiter: () => {},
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
});
