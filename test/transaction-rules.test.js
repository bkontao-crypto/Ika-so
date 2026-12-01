import test from "node:test";
import assert from "node:assert/strict";
import {
  TRANSACTION_TYPES, TRANSACTION_STATUS, COMMISSION_POLICY,
  transactionDraftErrors, validationErrors, canTransitionTransaction,
  checkTransactionTransition, commissionSnapshot, commissionEligibility,
} from "../server/lib/transaction-rules.js";

const validDraft = {
  type: TRANSACTION_TYPES.RENTAL, listingId: "listing-123", ownerId: "owner-123",
  counterpartyId: "tenant-123", declaredAmount: 100_000, currency: "XOF", concludedAt: "2026-12-01",
};
const evidence = {
  declaredConfirmed: true, contractReference: "BAIL-2026-001",
  proofs: [{ id: "proof-123", kind: "CONTRACT" }],
};

test("dossier de location et de vente : champs obligatoires et montant entier", () => {
  assert.deepEqual(transactionDraftErrors(validDraft), []);
  assert.deepEqual(transactionDraftErrors({ ...validDraft, type: TRANSACTION_TYPES.SALE }), []);
  assert.match(transactionDraftErrors({ ...validDraft, declaredAmount: 1.5 }).join(" "), /entier positif/);
  assert.match(transactionDraftErrors({ ...validDraft, currency: "xof" }).join(" "), /Devise invalide/);
  assert.match(transactionDraftErrors({ ...validDraft, listingId: "" }).join(" "), /Annonce d'origine/);
});

test("un dossier ne peut être validé sans déclaration, contrat et justificatif", () => {
  assert.deepEqual(validationErrors(evidence), []);
  assert.match(validationErrors({ ...evidence, declaredConfirmed: false }).join(" "), /explicitement déclarée/);
  assert.match(validationErrors({ ...evidence, contractReference: "" }).join(" "), /Référence contractuelle/);
  assert.match(validationErrors({ ...evidence, proofs: [] }).join(" "), /justificatif/);
});

test("transitions : parcours contrôlé et annulation terminale", () => {
  assert.equal(canTransitionTransaction("DECLARED", "UNDER_REVIEW"), true);
  assert.equal(canTransitionTransaction("DECLARED", "VALIDATED"), false);
  assert.equal(canTransitionTransaction("VALIDATED", "CANCELLED"), true);
  assert.equal(canTransitionTransaction("CANCELLED", "UNDER_REVIEW"), false);
  assert.equal(checkTransactionTransition({ from: "UNDER_REVIEW", to: "VALIDATED", evidence }).ok, true);
  assert.equal(checkTransactionTransition({ from: "UNDER_REVIEW", to: "VALIDATED", evidence: {} }).ok, false);
});

test("commission : payeur A, bénéficiaire IKA SÔ, taux pending, aucun calcul ni exigibilité", () => {
  assert.deepEqual(commissionSnapshot(), {
    status: "PENDING", payer: "OWNER_OR_AGENCY", beneficiary: "IKA_SO",
    rate: null, amount: null, due: false, payable: false,
  });
  const result = commissionEligibility({
    contractReference: "BAIL-2026-001", attributionId: "agency-123",
    declaredConfirmed: true, transactionStatus: TRANSACTION_STATUS.VALIDATED, legalApproval: true,
  });
  assert.equal(result.eligible, false);
  assert.equal(result.due, false);
  assert.equal(result.payable, false);
  assert.equal(result.amount, null);
  assert.match(result.reasons.join(" "), /Barème de commission en attente/);
  assert.equal(COMMISSION_POLICY.rate, null);
});

test("une déclaration ou une validation seule ne crée jamais de commission exigible", () => {
  for (const status of Object.values(TRANSACTION_STATUS)) {
    const result = commissionEligibility({ transactionStatus: status, declaredConfirmed: true });
    assert.equal(result.due, false);
    assert.equal(result.payable, false);
    assert.equal(result.amount, null);
  }
});
