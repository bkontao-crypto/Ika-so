import test from "node:test";
import assert from "node:assert/strict";
import { getAgencyApplicationState } from "../public/js/agency-application-state.js";

test("Agence approuvée sans RCCM accepté reste en attente de vérification", () => {
  const state = getAgencyApplicationState([{ type: "AGENCE", status: "APPROVED", agency_proof_status: "PENDING" }]);
  assert.equal(state.pending?.status, "APPROVED");
  assert.equal(state.verified, undefined);
});

test("Agence approuvée avec RCCM accepté est présentée comme vérifiée", () => {
  const state = getAgencyApplicationState([{ type: "AGENCE", status: "APPROVED", agency_proof_status: "ACCEPTED" }]);
  assert.equal(state.pending, undefined);
  assert.equal(state.verified?.agency_proof_status, "ACCEPTED");
});

test("RCCM accepté sans approbation de la demande ne débloque pas le statut Agence", () => {
  const state = getAgencyApplicationState([{ type: "AGENCE", status: "UNDER_REVIEW", agency_proof_status: "ACCEPTED" }]);
  assert.equal(state.pending?.status, "UNDER_REVIEW");
  assert.equal(state.verified, undefined);
});

test("Une demande en cours reste prioritaire sur un ancien dossier Agence vérifié", () => {
  const state = getAgencyApplicationState([
    { type: "AGENCE", status: "PENDING", agency_proof_status: "PENDING" },
    { type: "AGENCE", status: "APPROVED", agency_proof_status: "ACCEPTED" },
  ]);
  assert.equal(state.pending?.status, "PENDING");
  assert.equal(state.verified, undefined);
  assert.equal(state.latest?.status, "PENDING");
});

test("Une demande AGENCE plus récente refusée neutralise un ancien dossier vérifié", () => {
  const state = getAgencyApplicationState([
    { type: "AGENCE", status: "REJECTED", agency_proof_status: "ACCEPTED" },
    { type: "AGENCE", status: "APPROVED", agency_proof_status: "ACCEPTED" },
  ]);
  assert.equal(state.verified, undefined);
  assert.equal(state.rejected?.status, "REJECTED");
});
