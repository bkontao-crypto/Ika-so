// Règles pures du programme des apporteurs (Phase 4) : codes, attribution (premier apporteur gagne), commission due. Sans base de données.
import test from "node:test";
import assert from "node:assert/strict";
import { ATTRIBUTION_DAYS_DEFAULT, ACTIVITY_CODES, attributionDays, commissionDue, generateCode, normalizeCode, rateErrors, resolveClaim, validUntil } from "../server/lib/referral-rules.js";

const now = new Date("2026-12-01T10:00:00Z");
const day = 86_400_000;
const active = (over = {}) => ({ partnerId: "p1", status: "ACTIVE", validUntil: new Date(now.getTime() + 10 * day).toISOString(), ...over });

test("generateCode : 8 caractères sans signes ambigus, acceptés par normalizeCode", () => {
  for (let i = 0; i < 200; i += 1) {
    const code = generateCode();
    assert.match(code, /^[A-HJ-NP-Z2-9]{8}$/);
    assert.equal(normalizeCode(code), code);
  }
  assert.equal(generateCode(6).length, 6);
});

test("normalizeCode : majuscules, espaces retirés, refuse le mal formé", () => {
  assert.equal(normalizeCode(" ab cd 2345 "), "ABCD2345");
  assert.equal(normalizeCode("abc"), null);
  assert.equal(normalizeCode("ABCD-2345"), null);
  assert.equal(normalizeCode("A".repeat(13)), null);
  assert.equal(normalizeCode(null), null);
  assert.equal(normalizeCode(undefined), null);
});

test("attributionDays : 30 jours par défaut, valeurs invalides ignorées, plafond 365", () => {
  assert.equal(ATTRIBUTION_DAYS_DEFAULT, 30);
  assert.equal(attributionDays(undefined), 30);
  assert.equal(attributionDays({}), 30);
  assert.equal(attributionDays({ attributionDays: 0 }), 30);
  assert.equal(attributionDays({ attributionDays: 366 }), 30);
  assert.equal(attributionDays({ attributionDays: 2.5 }), 30);
  assert.equal(attributionDays({ attributionDays: "abc" }), 30);
  assert.equal(attributionDays({ attributionDays: 90 }), 90);
  assert.equal(attributionDays({ attributionDays: 365 }), 365);
});

test("validUntil : ajoute le nombre de jours", () => {
  assert.equal(validUntil(now, 30).toISOString(), "2026-12-31T10:00:00.000Z");
});

test("resolveClaim : sans attribution, la revendication est accordée", () => {
  assert.deepEqual(resolveClaim({ partnerId: "p1", partnerUserId: "u1", prospectUserId: "u9", now }), { outcome: "GRANTED", reason: null });
});

test("resolveClaim : le premier apporteur gagne tant que son attribution court", () => {
  assert.deepEqual(resolveClaim({ existing: active(), partnerId: "p2", partnerUserId: "u2", prospectUserId: "u9", now }), { outcome: "REJECTED", reason: "FIRST_WINS" });
  assert.deepEqual(resolveClaim({ existing: active(), partnerId: "p1", partnerUserId: "u1", prospectUserId: "u9", now }), { outcome: "KEPT", reason: null }, "même apporteur : rien ne change");
});

test("resolveClaim : une attribution expirée est remplacée ; une contestée gèle toute nouvelle revendication", () => {
  const expired = active({ validUntil: new Date(now.getTime() - day).toISOString() });
  assert.deepEqual(resolveClaim({ existing: expired, partnerId: "p2", partnerUserId: "u2", prospectUserId: "u9", now }), { outcome: "REPLACED", reason: null });
  assert.deepEqual(resolveClaim({ existing: active({ validUntil: now.toISOString() }), partnerId: "p2", partnerUserId: "u2", prospectUserId: "u9", now }), { outcome: "REPLACED", reason: null }, "échéance atteinte");
  assert.deepEqual(resolveClaim({ existing: active({ status: "CONTESTED" }), partnerId: "p2", partnerUserId: "u2", prospectUserId: "u9", now }), { outcome: "REJECTED", reason: "CONTESTED" });
});

test("resolveClaim : un apporteur ne peut pas se parrainer lui-même ; données incomplètes refusées", () => {
  assert.deepEqual(resolveClaim({ partnerId: "p1", partnerUserId: "u1", prospectUserId: "u1", now }), { outcome: "REJECTED", reason: "SELF" });
  assert.deepEqual(resolveClaim({ partnerId: "", prospectUserId: "u9", now }), { outcome: "REJECTED", reason: "INVALID" });
  assert.deepEqual(resolveClaim({ partnerId: "p1", prospectUserId: "", now }), { outcome: "REJECTED", reason: "INVALID" });
});

const attribution = { status: "ACTIVE", attributedAt: new Date(now.getTime() - 5 * day).toISOString(), validUntil: new Date(now.getTime() + 25 * day).toISOString() };
const rate = { amount: 1000, currency: "XOF", active: true };

test("commissionDue : due si attribution en cours, résultat pendant la validité, barème actif dans la bonne devise", () => {
  assert.deepEqual(commissionDue({ activity: "OWNER_REFERRED", attribution, occurredAt: now, rate, currency: "XOF" }), { due: true, reason: null, amount: 1000, currency: "XOF" });
  assert.equal(commissionDue({ activity: "AGENCY_CLIENT", attribution, occurredAt: now, rate: { ...rate, amount: 0 }, currency: "XOF" }).amount, 0);
  assert.deepEqual(ACTIVITY_CODES, ["OWNER_REFERRED", "AGENCY_CLIENT"]);
});

test("commissionDue : refuse sans attribution en cours, hors validité, barème inactif, invalide ou devise différente", () => {
  const base = { activity: "OWNER_REFERRED", attribution, occurredAt: now, rate, currency: "XOF" };
  assert.equal(commissionDue({ ...base, activity: "LOCATION" }).reason, "ACTIVITY_UNKNOWN");
  assert.equal(commissionDue({ ...base, attribution: null }).reason, "NO_ATTRIBUTION");
  for (const status of ["EXPIRED", "CONTESTED", "CANCELLED"]) assert.equal(commissionDue({ ...base, attribution: { ...attribution, status } }).reason, "NO_ATTRIBUTION");
  assert.equal(commissionDue({ ...base, occurredAt: new Date(now.getTime() + 26 * day) }).reason, "OUTSIDE_VALIDITY", "après la fin");
  assert.equal(commissionDue({ ...base, occurredAt: new Date(now.getTime() - 6 * day) }).reason, "OUTSIDE_VALIDITY", "avant l'attribution");
  assert.equal(commissionDue({ ...base, occurredAt: "pas une date" }).reason, "DATE_INVALID");
  assert.equal(commissionDue({ ...base, rate: { ...rate, active: false } }).reason, "RATE_INACTIVE");
  assert.equal(commissionDue({ ...base, rate: undefined }).reason, "RATE_INACTIVE");
  assert.equal(commissionDue({ ...base, rate: { ...rate, amount: 10.5 } }).reason, "RATE_INVALID");
  assert.equal(commissionDue({ ...base, rate: { ...rate, amount: -1 } }).reason, "RATE_INVALID");
  assert.equal(commissionDue({ ...base, currency: "GNF" }).reason, "CURRENCY_MISMATCH");
  assert.equal(commissionDue({ ...base, currency: undefined }).reason, "CURRENCY_MISMATCH");
});

test("rateErrors : barème valide ou erreurs listées", () => {
  assert.deepEqual(rateErrors({ activity: "OWNER_REFERRED", country: "ML", currency: "XOF", amount: 1000 }), []);
  assert.equal(rateErrors({ activity: "RECRUTEMENT", country: "ML", currency: "XOF", amount: 1000 }).length, 1, "aucune activité de recrutement de partenaires");
  assert.equal(rateErrors({ activity: "OWNER_REFERRED", country: "mali", currency: "xof", amount: 1000.5 }).length, 3);
  assert.equal(rateErrors({}).length, 4);
});
