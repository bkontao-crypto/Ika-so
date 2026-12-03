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

test("TASK-019 : le type choisi oriente la redirection ; aucun libellé de rôle n'est envoyé avant la décision de l'équipe", () => {
  assert.doesNotMatch(login, /registrationDisplayRole|displayRole/, "le navigateur n'écrit plus le rôle affiché");
  assert.match(login, /body:\s*\{\s*phone:\s*otpPhone\s*\}/);
  assert.match(login, /selectedAccountType === "AGENCY"\s*\? "\/devenir-annonceur\?type=agence"/);
  assert.match(login, /selectedAccountType === "OWNER" \? "\/devenir-annonceur\?type=particulier" : ""/);
  assert.match(login, /if \(registrationTarget\) go\(registrationTarget\)/);
});
