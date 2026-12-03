import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const login = readFileSync(new URL("../public/js/pages/login.js", import.meta.url), "utf8");

test("TASK-019 : aucune redirection sans validation du code OTP", () => {
  assert.doesNotMatch(login, /Continuer sans vérification|ika-auth-skip/,
    "le parcours ne doit pas proposer de contourner la vérification du téléphone");
  const verify = login.indexOf('api("/me/otp/verify"');
  const advertiserRedirect = login.indexOf("if (registrationTarget) go(registrationTarget)", verify);
  assert.ok(verify >= 0, "la validation OTP serveur doit être appelée");
  assert.ok(advertiserRedirect > verify, "la redirection annonceur doit intervenir après la validation OTP");
});

test("TASK-019 : après création du compte, le parcours lance la demande OTP", () => {
  const register = login.indexOf('api("/auth/register"');
  const otp = login.indexOf("await sendOtp()", register);
  assert.ok(register >= 0, "l'inscription serveur doit être appelée");
  assert.ok(otp > register, "la demande OTP doit suivre la création du compte");
});

test("TASK-019 : type de compte et rôle métier sont séparés et envoyés à l'inscription", () => {
  assert.match(login, /name: "accountKind"/);
  assert.match(login, /name: "marketplaceRole"/);
  assert.match(login, /INDIVIDUAL: \[\["BUYER", "Acheteur"\], \["TENANT", "Locataire"\], \["OWNER", "Propriétaire"\]\]/);
  assert.match(login, /PROFESSIONAL: \[\["AGENCY", "Agence immobilière"\], \["AGENT", "Agent immobilier"\], \["BROKER", "Démarcheur mandaté"\]\]/);
  assert.match(login, /accountKind: selectedAccountKind, marketplaceRole: selectedMarketplaceRole/);
  assert.match(login, /selectedMarketplaceRole === "AGENCY"/);
  assert.match(login, /\["OWNER", "AGENT", "BROKER"\]\.includes\(selectedMarketplaceRole\)/);
});

test("TASK-019 : aucune redirection annonceur ni validation contournée avant le code OTP", () => {
  assert.doesNotMatch(login, /registrationDisplayRole|displayRole/, "le navigateur ne transmet aucun displayRole à l'OTP");
  assert.match(login, /body:\s*\{\s*phone:\s*otpPhone\s*\}/);
  const verify = login.indexOf('api("/me/otp/verify"');
  const redirect = login.indexOf("if (registrationTarget) go(registrationTarget)", verify);
  assert.ok(verify >= 0 && redirect > verify, "la redirection annonceur suit la validation OTP");
});
