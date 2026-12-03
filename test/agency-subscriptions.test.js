import { test } from "node:test";
import { createAgencySubscriptions } from "../server/services/agency-subscriptions.js";
import assert from "node:assert/strict";
import {
  AGENCY_PLAN_DEFAULTS, AGENCY_DURATIONS_MONTHS, AGENCY_WARNING_DAYS, AGENCY_GRACE_DAYS,
  AGENCY_SUBSCRIPTION_STATUSES, SPONSORSHIP_DURATIONS_DAYS, SPONSORSHIP_DEFAULT_PRICES_XOF,
  SPONSORSHIP_PLACEMENTS, agencySubscriptionStatus, agencySubscriptionAllowsBenefits,
  agencySubscriptionPrice, sponsorshipPrice, renewedAgencyEnd, agencyPlanChangeAllowed, assertProgressiveAgencyBenefits,
  nextFairSponsorshipCampaign, incrementSponsorshipImpressions,
} from "../server/lib/agency-subscriptions.js";

const now = new Date("2026-12-01T12:00:00.000Z");

test("catalogue initial agence : trois formules indicatives et durées autorisées", () => {
  assert.deepEqual(AGENCY_PLAN_DEFAULTS.map((p) => [p.code, p.monthlyPriceXof]), [
    ["STANDARD", 5000], ["PROFESSIONNELLE", 15000], ["ENTREPRISE", 30000],
  ]);
  assert.deepEqual(AGENCY_DURATIONS_MONTHS, [1, 3, 6, 12]);
  assert.deepEqual(AGENCY_SUBSCRIPTION_STATUSES, ["SCHEDULED", "ACTIVE", "EXPIRING", "GRACE", "SUSPENDED", "CANCELLED"]);
  assert.equal(AGENCY_WARNING_DAYS, 7);
  assert.equal(AGENCY_GRACE_DAYS, 3);
});

test("états : actif, expirant à J-7, grâce de trois jours, puis suspendu", () => {
  assert.equal(agencySubscriptionStatus({ startsAt: "2026-12-02T12:00:00Z", endsAt: "2027-01-02T12:00:00Z", now }), "SCHEDULED");
  assert.equal(agencySubscriptionStatus({ endsAt: "2026-12-20T12:00:00Z", now }), "ACTIVE");
  assert.equal(agencySubscriptionStatus({ endsAt: "2026-12-08T12:00:00Z", now }), "EXPIRING");
  assert.equal(agencySubscriptionStatus({ endsAt: "2026-12-01T12:00:00Z", now }), "GRACE");
  assert.equal(agencySubscriptionStatus({ endsAt: "2026-12-01T12:00:00Z", now: new Date("2026-12-04T12:00:00Z") }), "SUSPENDED");
  assert.equal(agencySubscriptionStatus({ endsAt: "2026-12-01T12:00:00Z", status: "CANCELLED", now }), "CANCELLED");
});

test("avantages : restent actifs pendant la grâce, coupés après suspension ou résiliation", () => {
  assert.equal(agencySubscriptionAllowsBenefits("SCHEDULED"), false);
  assert.equal(agencySubscriptionAllowsBenefits("ACTIVE"), true);
  assert.equal(agencySubscriptionAllowsBenefits("EXPIRING"), true);
  assert.equal(agencySubscriptionAllowsBenefits("GRACE"), true);
  assert.equal(agencySubscriptionAllowsBenefits("SUSPENDED"), false);
  assert.equal(agencySubscriptionAllowsBenefits("CANCELLED"), false);
});

test("changement de formule : bloqué jusqu'à l'échéance exacte, y compris pendant la grâce", () => {
  assert.equal(agencyPlanChangeAllowed({ currentEndsAt: "2026-12-20T12:00:00Z", now }), false);
  assert.equal(agencyPlanChangeAllowed({ currentEndsAt: "2026-12-01T12:00:00Z", now }), true);
  assert.equal(agencyPlanChangeAllowed({ currentEndsAt: "2026-11-30T12:00:00Z", now }), true);
  assert.equal(agencyPlanChangeAllowed({ currentEndsAt: null, now }), true);
});

test("prix agence : tarif mensuel multiplié par la durée, sans remise automatique", () => {
  assert.equal(agencySubscriptionPrice(5000, 1), 5000);
  assert.equal(agencySubscriptionPrice(15000, 3), 45000);
  assert.equal(agencySubscriptionPrice(30000, 12), 360000);
  assert.throws(() => agencySubscriptionPrice(5000, 2), /Durée/);
  assert.throws(() => agencySubscriptionPrice(-1, 1), /Prix/);
});

test("renouvellement : repart de la date la plus tardive et gère les fins de mois", () => {
  assert.equal(renewedAgencyEnd({ currentEndsAt: "2027-01-31T12:00:00Z", now, months: 1 }).toISOString(), "2027-02-28T12:00:00.000Z");
  assert.equal(renewedAgencyEnd({ currentEndsAt: "2026-11-01T12:00:00Z", now, months: 1 }).toISOString(), "2027-01-01T12:00:00.000Z");
});

test("prix sponsoring : durées et tarifs indicatifs modifiables", () => {
  assert.deepEqual(SPONSORSHIP_DURATIONS_DAYS, [3, 7, 15, 30]);
  assert.deepEqual(SPONSORSHIP_DEFAULT_PRICES_XOF, { 3: 1000, 7: 2000, 15: 3500, 30: 5000 });
  assert.equal(sponsorshipPrice(15), 3500);
  assert.equal(sponsorshipPrice(15, { 3: 1200, 7: 2200, 15: 4000, 30: 6000 }), 4000);
  assert.throws(() => sponsorshipPrice(5), /Durée/);
});

test("emplacements sponsoring : uniquement les cinq emplacements approuvés", () => {
  assert.deepEqual(SPONSORSHIP_PLACEMENTS, ["HOMEPAGE", "CITY", "NEIGHBORHOOD", "CATEGORY", "RECOMMENDATIONS"]);
});

test("progression des avantages : les valeurs numériques et booléennes ne régressent pas", () => {
  const plans = [
    { code: "STANDARD", rank: 1, benefits: { quota: 5, analytics: false, team: false } },
    { code: "PROFESSIONNELLE", rank: 2, benefits: { quota: 20, analytics: true, team: false } },
    { code: "ENTREPRISE", rank: 3, benefits: { quota: 50, analytics: true, team: true } },
  ];
  assert.equal(assertProgressiveAgencyBenefits(plans), true);
  assert.throws(() => assertProgressiveAgencyBenefits([
    plans[0], plans[1], { ...plans[2], benefits: { quota: 10, analytics: true, team: true } },
  ]), /non progressif/);
  assert.equal(assertProgressiveAgencyBenefits([plans[1], plans[0], plans[2]]), true); // le contrôle ordonne par rang, indépendamment de l’ordre reçu
});

test("rotation équitable : campagne avec moins d'impressions d'abord", () => {
  const campaigns = [
    { id: "c1", eligible: true, impressions: 10, lastShownAt: "2026-12-01T11:00:00Z" },
    { id: "c2", eligible: true, impressions: 9, lastShownAt: "2026-12-01T11:59:00Z" },
    { id: "c3", eligible: false, impressions: 0, lastShownAt: null },
  ];
  assert.equal(nextFairSponsorshipCampaign(campaigns).id, "c2");
});

test("rotation équitable : égalité départagée par dernière diffusion puis identifiant", () => {
  const campaigns = [
    { id: "b", eligible: true, impressions: 4, lastShownAt: "2026-12-01T11:00:00Z" },
    { id: "a", eligible: true, impressions: 4, lastShownAt: "2026-12-01T10:00:00Z" },
    { id: "c", eligible: true, impressions: 4, lastShownAt: null },
  ];
  assert.equal(nextFairSponsorshipCampaign(campaigns).id, "c");
  assert.equal(nextFairSponsorshipCampaign([{ id: "b", eligible: true, impressions: 0 }, { id: "a", eligible: true, impressions: 0 }]).id, "a");
  assert.equal(nextFairSponsorshipCampaign([{ id: "x", eligible: false, impressions: 0 }]), null);
});

test("compteur d'impressions : incrément strict et sans débordement", () => {
  assert.equal(incrementSponsorshipImpressions(0), 1);
  assert.equal(incrementSponsorshipImpressions(10), 11);
  assert.throws(() => incrementSponsorshipImpressions(-1), /Compteur/);
  assert.throws(() => incrementSponsorshipImpressions(Number.MAX_SAFE_INTEGER), /Compteur/);
});


test("Option C : le service abonnements refuse un compte agence non vérifié", async () => {
  const calls = [];
  const db = { query: async (sql) => { calls.push(sql); return []; } };
  const svc = createAgencySubscriptions({
    db, accounts: {}, orders: {}, moderationAudit: {},
    monetization: { categoriesOf: async () => ["ADVERTISER"] },
  });
  await assert.rejects(svc.mine("agency-pending"), (error) =>
    error.status === 403 && /comptes agence/.test(error.message));
  assert.equal(calls.length, 0, "aucune donnée d'abonnement consultée avant validation AGENCY");
});

test("Option C : le service abonnements laisse passer une catégorie AGENCY validée", async () => {
  const db = { query: async () => [] };
  const svc = createAgencySubscriptions({
    db, accounts: {}, orders: {}, moderationAudit: {},
    monetization: { categoriesOf: async () => ["AGENCY"] },
  });
  const result = await svc.mine("agency-verified");
  assert.equal(result.current, null);
  assert.deepEqual(result.history, []);
});
