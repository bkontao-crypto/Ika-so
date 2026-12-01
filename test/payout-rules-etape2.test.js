// Retraits, règles pures de l'étape 2 (TASK-014) : mode manuel fermé par défaut, transitions, seconde validation, motif, référence, frais, solde.
import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_LIMIT, manualOpen, canTransition, needsSecondApproval, checkVerification, checkReason, checkReference, checkFee, checkExecutionBalance,
} from "../server/lib/payout-rules.js";

const LIMIT = { min: 5000, max: 200000, secondApproval: 100000 };

test("mode manuel : il faut l'interrupteur général ET le sien, chacun à true", () => {
  assert.equal(manualOpen({ enabled: true }, { enabled: true }), true);
  assert.equal(manualOpen({ enabled: true }, null), false);
  assert.equal(manualOpen({ enabled: true }, {}), false);
  assert.equal(manualOpen({ enabled: true }, { enabled: "true" }), false);
  assert.equal(manualOpen(null, { enabled: true }), false);
  assert.equal(manualOpen({ enabled: false }, { enabled: true }), false);
  assert.equal(manualOpen(undefined, undefined), false);
});

test("transitions : un statut final ne change plus ; PAID ne peut que passer à FAILED", () => {
  const allowed = [["REQUESTED", "APPROVED"], ["REQUESTED", "REJECTED"], ["REQUESTED", "CANCELLED"], ["APPROVED", "REJECTED"], ["APPROVED", "PAID"], ["APPROVED", "FAILED"], ["PAID", "FAILED"]];
  for (const [from, to] of allowed) assert.equal(canTransition(from, to), true, `${from} -> ${to}`);
  const refused = [["REQUESTED", "PAID"], ["REQUESTED", "FAILED"], ["APPROVED", "CANCELLED"], ["APPROVED", "REQUESTED"], ["PAID", "REJECTED"], ["PAID", "APPROVED"],
    ["PAID", "PAID"], ["REJECTED", "APPROVED"], ["CANCELLED", "APPROVED"], ["FAILED", "PAID"], ["FAILED", "FAILED"], ["INCONNU", "APPROVED"], ["toString", "PAID"]];
  for (const [from, to] of refused) assert.equal(canTransition(from, to), false, `${from} -> ${to}`);
});

test("seconde validation : seuil inclus ; sans seuil valide ou montant illisible, elle est exigée", () => {
  assert.equal(needsSecondApproval(99999, LIMIT), false);
  assert.equal(needsSecondApproval(100000, LIMIT), true);
  assert.equal(needsSecondApproval(150000, LIMIT), true);
  assert.equal(needsSecondApproval(5000, LIMIT), false);
  assert.equal(needsSecondApproval(5000, null), true);
  assert.equal(needsSecondApproval(5000, { min: 20, max: 10, secondApproval: 5 }), true);
  for (const amount of [0, -1, 1.5, Number.NaN, "5000"]) assert.equal(needsSecondApproval(amount, LIMIT), true, String(amount));
});

test("vérification du moyen de paiement : VERIFIED ou REJECTED ; un refus demande un motif", () => {
  assert.deepEqual(checkVerification({ decision: "VERIFIED" }), { ok: true, decision: "VERIFIED", note: "" });
  assert.deepEqual(checkVerification({ decision: "VERIFIED", note: "  Pièce vue  " }), { ok: true, decision: "VERIFIED", note: "Pièce vue" });
  assert.deepEqual(checkVerification({ decision: "REJECTED", note: "Numéro au nom d'un tiers" }), { ok: true, decision: "REJECTED", note: "Numéro au nom d'un tiers" });
  assert.equal(checkVerification({ decision: "REJECTED" }).ok, false);
  assert.equal(checkVerification({ decision: "REJECTED", note: "ab" }).ok, false);
  assert.equal(checkVerification({ decision: "VERIFIED", note: "x".repeat(501) }).ok, false);
  for (const decision of ["PENDING", "verified", "", undefined, null]) assert.equal(checkVerification({ decision }).ok, false, String(decision));
});

test("motif obligatoire : 3 à 500 caractères après nettoyage", () => {
  assert.deepEqual(checkReason("  Numéro injoignable "), { ok: true, reason: "Numéro injoignable" });
  assert.equal(checkReason("abc").ok, true);
  assert.equal(checkReason("x".repeat(500)).ok, true);
  for (const bad of ["ab", "   ", "", null, undefined, "x".repeat(501)]) assert.equal(checkReason(bad).ok, false, String(bad));
});

test("référence de transaction : obligatoire, 4 à 80 caractères, jeu de caractères limité, espaces ramenés à un", () => {
  assert.deepEqual(checkReference("OM-2026/12.01_ab"), { ok: true, reference: "OM-2026/12.01_ab" });
  assert.deepEqual(checkReference("  AB   12  "), { ok: true, reference: "AB 12" });
  assert.equal(checkReference("ABC1").ok, true);
  assert.equal(checkReference("A" + "b".repeat(79)).ok, true);
  for (const bad of ["abc", "", "   ", null, undefined, "A" + "b".repeat(80), "-ABC1", "é123", "AB\u00001234", "AB<script>", "AB;DROP"]) {
    assert.equal(checkReference(bad).ok, false, String(bad));
  }
});

test("frais du fournisseur : absents ou 0 = aucun ; sinon entier positif borné", () => {
  for (const none of [undefined, null, ""]) assert.deepEqual(checkFee(none), { ok: true, fee: 0 }, String(none));
  assert.deepEqual(checkFee(0), { ok: true, fee: 0 });
  assert.deepEqual(checkFee(150), { ok: true, fee: 150 });
  assert.deepEqual(checkFee(MAX_LIMIT), { ok: true, fee: MAX_LIMIT });
  for (const bad of [-1, 1.5, "150", Number.NaN, Number.POSITIVE_INFINITY, MAX_LIMIT + 1, {}, true]) assert.equal(checkFee(bad).ok, false, String(bad));
});

test("solde au versement : disponible moins les autres demandes ouvertes doit couvrir le montant", () => {
  assert.deepEqual(checkExecutionBalance({ amount: 5000, available: 5000, reservedOthers: 0 }), { ok: true });
  assert.deepEqual(checkExecutionBalance({ amount: 5000, available: 9000, reservedOthers: 4000 }), { ok: true });
  const short = checkExecutionBalance({ amount: 5000, available: 9000, reservedOthers: 5000 });
  assert.equal(short.ok, false);
  assert.match(short.reason, /4000 disponible pour 5000/);
  assert.match(checkExecutionBalance({ amount: 5000, available: 100, reservedOthers: 500 }).reason, /0 disponible pour 5000/);
  for (const bad of [{ amount: 5000.5, available: 9000, reservedOthers: 0 }, { amount: 5000, available: Number.NaN, reservedOthers: 0 },
    { amount: 5000, available: 9000, reservedOthers: "0" }, { amount: "5000", available: 9000, reservedOthers: 0 }]) {
    assert.equal(checkExecutionBalance(bad).ok, false, JSON.stringify(bad));
  }
});
