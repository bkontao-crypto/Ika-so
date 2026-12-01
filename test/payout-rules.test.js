// Retraits, règles pures (TASK-014 étape 1) : interrupteur fermé par défaut, seuils, contrôle du solde, moyen de paiement.
import test from "node:test";
import assert from "node:assert/strict";
import { switchOpen, validLimit, normalizeLimits, checkRequest, checkMethod, methodChanged } from "../server/lib/payout-rules.js";

const XOF = { XOF: { min: 5000, max: 200000, secondApproval: 100000 } };

test("interrupteur : seul { enabled: true } ouvre", () => {
  for (const v of [null, undefined, {}, { enabled: "true" }, { enabled: 1 }, [], "on", { enabled: false }]) assert.equal(switchOpen(v), false);
  assert.equal(switchOpen({ enabled: true }), true);
});

test("seuils : entiers positifs, minimum ≤ maximum, seconde validation ≤ maximum, devises bien formées", () => {
  assert.deepEqual(validLimit(XOF.XOF), XOF.XOF);
  for (const bad of [{ min: 0, max: 10, secondApproval: 5 }, { min: 20, max: 10, secondApproval: 5 }, { min: 1, max: 10, secondApproval: 11 },
    { min: 1.5, max: 10, secondApproval: 5 }, { min: "1", max: 10, secondApproval: 5 }, { min: 1, max: 2_000_000_000, secondApproval: 5 }, null]) {
    assert.equal(validLimit(bad), null, JSON.stringify(bad));
  }
  assert.deepEqual(normalizeLimits({ ...XOF, xof: XOF.XOF, EUR: { min: 1 }, "X1F": XOF.XOF }), XOF);
  assert.deepEqual(normalizeLimits("n'importe quoi"), {});
});

test("demande : montant, devise configurée, seuils et solde réclamable", () => {
  const base = { currency: "XOF", limits: XOF, available: 50000, reserved: 0 };
  assert.deepEqual(checkRequest({ ...base, amount: 5000 }), { ok: true });
  assert.deepEqual(checkRequest({ ...base, amount: 50000 }), { ok: true });
  assert.match(checkRequest({ ...base, amount: 4999 }).reason, /minimum/);
  assert.match(checkRequest({ ...base, amount: 200001, available: 900000 }).reason, /maximum/);
  assert.match(checkRequest({ ...base, amount: 50001 }).reason, /Solde insuffisant/);
  assert.match(checkRequest({ ...base, amount: 30000, reserved: 25000 }).reason, /Solde insuffisant : 25000 XOF/);
  assert.match(checkRequest({ ...base, amount: 5000, currency: "EUR" }).reason, /pas configurés/);
  assert.match(checkRequest({ ...base, amount: 5000, limits: {} }).reason, /pas configurés/);
  for (const amount of [0, -5000, 5000.5, Number.NaN, "5000"]) assert.equal(checkRequest({ ...base, amount }).ok, false, String(amount));
  assert.equal(checkRequest({ ...base, amount: 5000, available: Number.NaN }).ok, false);
});

test("moyen de paiement : Orange Money, Wave, Moov Money seulement ; changement = retour en vérification", () => {
  for (const operator of ["ORANGE_MONEY", "WAVE", "MOOV_MONEY"]) assert.deepEqual(checkMethod({ operator, holderName: "Awa Traoré" }), { ok: true });
  for (const operator of ["BANK", "orange_money", "", undefined, "toString"]) assert.equal(checkMethod({ operator, holderName: "Awa" }).ok, false);
  assert.equal(checkMethod({ operator: "WAVE", holderName: " A " }).ok, false);
  const before = { operator: "WAVE", phone: "+22370000001", holder_name: "Awa" };
  assert.equal(methodChanged(before, { operator: "WAVE", phone: "+22370000001", holderName: "Awa" }), false);
  assert.equal(methodChanged(before, { operator: "WAVE", phone: "+22370000002", holderName: "Awa" }), true);
  assert.equal(methodChanged(before, { operator: "MOOV_MONEY", phone: "+22370000001", holderName: "Awa" }), true);
  assert.equal(methodChanged(before, { operator: "WAVE", phone: "+22370000001", holderName: "Awa T." }), true);
  assert.equal(methodChanged(null, { operator: "WAVE", phone: "+22370000001", holderName: "Awa" }), true);
});
