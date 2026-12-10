// Retraits (Phase 5, lot 5, TASK-014 étape 3) : écrans de l'équipe (Owner Center) et de l'apporteur. Les formats purs sont vérifiés sous Node ;
// les écrans eux-mêmes sont contrôlés par lecture du source (pas de navigateur ici : la recette navigateur reste à faire).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ACTION_LABEL, EVENT_LABEL, FILTERS, METHOD_STATUS_LABEL, METHOD_STATUS_TONE, OPEN_STATUSES, STATUS_LABEL, STATUS_TONE,
  claimableBalances, fromMinor, limitText, money, needsSecond, parseFee, rowActions, toMinor, unitLabel,
} from "../public/js/core/payout-format.js";
import { money as journalMoney } from "../public/js/owner/journal-format.js";
import { OPEN_STATUSES as SERVER_OPEN, STATUSES, needsSecondApproval } from "../server/lib/payout-rules.js";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const flat = (s) => s.replace(/[\s\u202f\u00a0]/g, " ");
const view = read("public/js/owner/v-payouts.js");
const page = read("public/js/pages/apporteur-retraits.js");
const format = read("public/js/core/payout-format.js");
const main = read("public/js/owner/main.js");
const space = read("public/js/pages/apporteur.js");
const routes = read("server/routes/economy-payouts.js");
const LIMIT = { min: 5000, max: 200000, secondApproval: 100000 };

test("les statuts affichés sont exactement ceux du serveur, avec libellé et teinte", () => {
  assert.deepEqual(Object.keys(STATUS_LABEL).sort(), [...STATUSES].sort());
  assert.deepEqual(Object.keys(STATUS_TONE).sort(), [...STATUSES].sort());
  assert.deepEqual([...OPEN_STATUSES], [...SERVER_OPEN]);
  assert.deepEqual(Object.keys(METHOD_STATUS_LABEL).sort(), ["PENDING", "REJECTED", "VERIFIED"]);
  assert.deepEqual(Object.keys(METHOD_STATUS_TONE).sort(), ["PENDING", "REJECTED", "VERIFIED"]);
  assert.equal(FILTERS.length, STATUSES.length + 1);
  assert.equal(FILTERS[0][0], "");
});

test("tous les événements de l'historique et toutes les actions ont un libellé français", () => {
  for (const kind of ["METHOD_SET", "METHOD_CHANGED", "METHOD_VERIFIED", "METHOD_REJECTED", "REQUESTED", "CANCELLED", "APPROVED", "SECOND_APPROVED", "REJECTED", "PAID", "FAILED"]) {
    assert.ok(EVENT_LABEL[kind], `libellé manquant : ${kind}`);
  }
  for (const action of ["history", "verify", "approve", "second", "reject", "execute", "fail"]) assert.ok(ACTION_LABEL[action], `libellé manquant : ${action}`);
});

test("money : même règle que le journal financier", () => {
  for (const [amount, currency] of [[25000, "XOF"], [1250, "EUR"], [-500, "XOF"], [0, "XOF"], [1.5, "XOF"], [Number.MAX_SAFE_INTEGER + 2, "XOF"], [100, "ZZZ"]]) {
    assert.equal(money(amount, currency), journalMoney(amount, currency), `${amount} ${currency}`);
  }
  assert.equal(flat(money(25000, "XOF")), "25 000 FCFA");
  assert.equal(unitLabel("XOF"), "FCFA");
  assert.equal(unitLabel("EUR"), "EUR");
});

test("toMinor : montant saisi → plus petite unité ; illisible, nul, trop précis ou trop grand → null", () => {
  assert.equal(toMinor("5 000", "XOF"), 5000);
  assert.equal(toMinor("5000", "XOF"), 5000);
  assert.equal(toMinor("12,50", "EUR"), 1250);
  assert.equal(toMinor("12.5", "EUR"), 1250);
  assert.equal(toMinor("12", "EUR"), 1200);
  for (const bad of ["5000,5", "0", "-5", "abc", "", "1e3", "12,505", "99999999999999999999", " ", null, undefined]) {
    assert.equal(toMinor(bad, bad === "12,505" ? "EUR" : "XOF"), null, String(bad));
  }
});

test("fromMinor : plus petite unité → texte à saisir", () => {
  assert.equal(fromMinor(5000, "XOF"), "5000");
  assert.equal(fromMinor(1250, "EUR"), "12,50");
  assert.equal(fromMinor(1.5, "XOF"), "");
  assert.equal(toMinor(fromMinor(200000, "XOF"), "XOF"), 200000);
  assert.equal(toMinor(fromMinor(1250, "EUR"), "EUR"), 1250);
});

test("parseFee : vide ou zéro = aucun frais, sinon un montant positif lisible", () => {
  assert.deepEqual(parseFee("", "XOF"), { ok: true, fee: 0 });
  assert.deepEqual(parseFee("0", "XOF"), { ok: true, fee: 0 });
  assert.deepEqual(parseFee("  ", "XOF"), { ok: true, fee: 0 });
  assert.deepEqual(parseFee("150", "XOF"), { ok: true, fee: 150 });
  assert.deepEqual(parseFee("1,25", "EUR"), { ok: true, fee: 125 });
  assert.equal(parseFee("abc", "XOF").ok, false);
  assert.equal(parseFee("-3", "XOF").ok, false);
});

test("needsSecond : même règle que le serveur (seuil inclus ; sans seuils valides : exigée)", () => {
  const cases = [[99999, LIMIT], [100000, LIMIT], [100001, LIMIT], [5000, LIMIT], [100000, undefined], [100000, {}], [100000, { min: 5000, max: 200000 }],
    [100000, { min: 9, max: 5, secondApproval: 3 }], [0, LIMIT], [-1, LIMIT], [1.5, LIMIT]];
  for (const [amount, limit] of cases) assert.equal(needsSecond(amount, limit), needsSecondApproval(amount, limit), `${amount} ${JSON.stringify(limit)}`);
  assert.equal(needsSecond(99999, LIMIT), false);
  assert.equal(needsSecond(100000, LIMIT), true);
});

test("rowActions : demande en attente", () => {
  const flags = { enabled: true, manual: true, superadmin: true, userId: "u-super" };
  const base = { status: "REQUESTED", methodStatus: "VERIFIED", secondRequired: false, secondApprovedBy: null, approvedBy: null };
  assert.deepEqual(rowActions(base, flags), ["history", "approve", "reject"]);
  assert.deepEqual(rowActions({ ...base, methodStatus: "PENDING" }, flags), ["history", "verify", "reject"]);
  assert.deepEqual(rowActions({ ...base, methodStatus: "REJECTED" }, flags), ["history", "reject"]);
  assert.deepEqual(rowActions(base, { ...flags, enabled: false }), ["history", "reject"], "retraits fermés : pas de validation, le rejet reste possible");
});

test("rowActions : demande validée, seconde validation et versement manuel", () => {
  const flags = { enabled: true, manual: true, superadmin: true, userId: "u-super" };
  const approved = { status: "APPROVED", methodStatus: "VERIFIED", secondRequired: false, secondApprovedBy: null, approvedBy: "u-staff" };
  assert.deepEqual(rowActions(approved, flags), ["history", "execute", "reject", "fail"]);
  assert.deepEqual(rowActions(approved, { ...flags, manual: false }), ["history", "reject", "fail"], "mode manuel fermé : pas de versement");
  assert.deepEqual(rowActions(approved, { ...flags, enabled: false }), ["history", "reject", "fail"], "retraits fermés : pas de versement");
  const waiting = { ...approved, secondRequired: true };
  assert.deepEqual(rowActions(waiting, flags), ["history", "second", "reject", "fail"], "seconde validation attendue : pas de versement");
  assert.deepEqual(rowActions({ ...waiting, approvedBy: "u-super" }, flags), ["history", "reject", "fail"], "pas de seconde validation par l'auteur de la première");
  assert.deepEqual(rowActions(waiting, { ...flags, superadmin: false }), ["history", "reject", "fail"]);
  assert.deepEqual(rowActions({ ...waiting, secondApprovedBy: "u-super" }, flags), ["history", "execute", "reject", "fail"]);
});

test("rowActions : demande close ou payée", () => {
  const flags = { enabled: true, manual: true, superadmin: true, userId: "u-super" };
  assert.deepEqual(rowActions({ status: "PAID" }, flags), ["history", "fail"]);
  assert.deepEqual(rowActions({ status: "PAID" }, { ...flags, superadmin: false }), ["history"], "l'échec après versement est réservé au Superadmin");
  for (const status of ["REJECTED", "CANCELLED", "FAILED"]) assert.deepEqual(rowActions({ status, methodStatus: "PENDING" }, flags), ["history"], status);
  assert.deepEqual(rowActions({ status: "REQUESTED", methodStatus: "VERIFIED" }), ["history", "reject"], "sans réglages : rien ne s'ouvre");
});

test("claimableBalances et limitText : une ligne par devise et par nature, jamais fusionnées", () => {
  const balances = [{ currency: "XOF", test: false, claimable: 5000 }, { currency: "XOF", test: true, claimable: 0 }, { currency: "EUR", test: true, claimable: 1250 }, { currency: "XOF", test: true, claimable: 1.5 }];
  assert.deepEqual(claimableBalances(balances).map((b) => `${b.currency}:${b.test}`), ["XOF:false", "EUR:true"]);
  assert.deepEqual(claimableBalances(undefined), []);
  assert.match(flat(limitText({ XOF: LIMIT }, "XOF")), /Minimum 5 000 FCFA, maximum 200 000 FCFA par demande\./);
  assert.match(limitText({}, "XOF"), /ne sont pas configurés/);
});

test("les actions des écrans existent côté serveur (méthode et chemin)", () => {
  const [mine, staff] = routes.split("export function buildStaffPayoutRoutes");
  for (const r of ['router.get("/"', 'router.put("/method"', 'router.post("/requests"', 'router.post("/requests/:id/cancel"']) assert.ok(mine.includes(r), `route apporteur manquante : ${r}`);
  for (const r of ['router.get("/"', 'router.get("/settings"', 'router.put("/settings/switch"', 'router.put("/settings/manual"', 'router.put("/settings/limits/:currency"',
    'router.post("/methods/:partnerId/verify"', 'router.get("/:id/history"', 'router.post("/:id/approve"', 'router.post("/:id/second-approve"', 'router.post("/:id/reject"',
    'router.post("/:id/execute"', 'router.post("/:id/fail"']) assert.ok(staff.includes(r), `route équipe manquante : ${r}`);
  for (const a of ["approve", "second-approve", "reject", "execute", "fail"]) assert.match(view, new RegExp(`post\\(r, "${a}"`), `action non branchée : ${a}`);
});

test("écran de l'équipe : toute écriture est confirmée, aucun versement manuel sans référence, PayDunya limité et contrôlé", () => {
  assert.doesNotMatch(view, /method:\s*"(DELETE|PATCH)"/);
  assert.equal((view.match(/method:\s*"PUT"/g) ?? []).length, 4, "interrupteur général, mode manuel, mode fournisseur, seuils");
  assert.equal((view.match(/method:\s*"POST"/g) ?? []).length, 2, "décisions et vérification du moyen de paiement");
  assert.equal((view.match(/confirm: true/g) ?? []).length, 6, "chaque écriture part avec confirm: true");
  assert.match(view, /confirmDialog\(/);
  assert.match(view, /formDialog\(/);
  assert.match(view, /PayDunya ne paie que Orange Money Mali après confirmation du statut par l'API/);
  assert.match(view, /ni de la monnaie électronique/);
  assert.match(view, /PayDunya non configuré/);
  assert.match(view, /pill\("warn", "Essai"\)/);
});

test("aucune injection de HTML ni style en ligne dans les écrans des retraits ; formats sans DOM", () => {
  for (const src of [view, page, format]) {
    assert.doesNotMatch(src, /innerHTML|outerHTML|insertAdjacentHTML|document\.write/);
    assert.doesNotMatch(src, /setAttribute\(\s*["\']style["\']|style\s*=\s*["\']|\.style\.setProperty\(|\.style\.[a-zA-Z]+\s*=/);
  }
  assert.doesNotMatch(format, /\bdocument\b|\bwindow\b|localStorage/);
  assert.doesNotMatch(view + page, /localStorage|sessionStorage/);
});

test("menu : « Retraits » dans Commerce & finances, branché sur payoutsView, réservé au Superadmin", () => {
  assert.match(main, /import \{ payoutsView \} from "\.\/v-payouts\.js";/);
  assert.match(main, /\["payouts", "wallet", "Retraits"/);
  assert.match(main, /payouts: payoutsView/);
  const group = main.match(/\["Commerce & finances", "wallet", \[[\s\S]*?\]\]\],/)?.[0] ?? "";
  assert.match(group, /"payouts"/);
  assert.match(group, /"wallets"/);
  assert.doesNotMatch(main.match(/const MODULE_OF = \{[^}]*\}/s)?.[0] ?? "", /payouts/);
});

test("espace de l'apporteur : bloc « Mes retraits » seulement pour un apporteur actif, sans bloquer le reste de l'espace", () => {
  assert.match(space, /import \{ payoutsBlock \} from "\/js\/pages\/apporteur-retraits\.js";/);
  assert.match(space, /p\?\.status === "ACTIVE" \? await api\("\/me\/payouts"\)\.catch\(\(\) => null\) : null/);
  assert.match(space, /payoutsBlock\(payouts, apporteurPage\)/);
  assert.match(space, /walletBlock\(wallet\)/);
  assert.match(page, /api\("\/me\/payouts\/method", \{ method: "PUT"/);
  assert.match(page, /api\("\/me\/payouts\/requests", \{ method: "POST"/);
  assert.match(page, /\/cancel`, \{ method: "POST"/);
  assert.doesNotMatch(page, /method:\s*"(DELETE|PATCH)"/);
});

test("espace de l'apporteur : retraits fermés = aucun formulaire, l'essai est signalé, ce n'est pas un service bancaire", () => {
  assert.match(page, /const open = p\.enabled === true;/);
  assert.match(page, /open \? requestBlock\(p, reload\) : null/);
  assert.match(page, /if \(p\.enabled !== true\) return h\("div", \{ class: "stack" \}, h\("h3", null, "Moyen de paiement"\)/);
  assert.match(page, /ce n'est pas un service bancaire/);
  assert.match(page, /\(essai\)/);
  assert.match(page, /Aucune somme à réclamer pour le moment/);
  assert.match(page, /Une demande en attente réserve la somme sur votre solde/);
});
