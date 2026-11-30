// Moteur de répartition (Phase 5, lot 3, étape 1 ; §21) : règles pures. Exemple du cahier, arrondi déterministe, plafond, seuil,
// priorité, conditions, devise, total jamais supérieur au montant, remboursement au prorata (décisions du propriétaire du 29/11/2026).
import test from "node:test";
import assert from "node:assert/strict";
import { BPS_MAX, PLATFORM, computeSplit, refundSplit, ruleErrors } from "../server/lib/split-rules.js";

const pct = (beneficiary, bps, over = {}) => ({ id: `r-${beneficiary}`, beneficiary, kind: "PERCENT", bps, ...over });
const fixed = (beneficiary, amount, currency = "XOF", over = {}) => ({ id: `r-${beneficiary}`, beneficiary, kind: "FIXED", amount, currency, ...over });
const total = (s) => s.platform + s.shares.reduce((n, x) => n + x.amount, 0);

test("exemple du cahier : 10 000 FCFA, partenaire 40 % → partenaire 4 000, IKA SÔ 6 000", () => {
  const s = computeSplit({ amount: 10_000, currency: "XOF", rules: [pct("partenaire-1", 4_000)] });
  assert.deepEqual(s.shares.map((x) => [x.beneficiary, x.amount]), [["partenaire-1", 4_000]]);
  assert.equal(s.platform, 6_000);
  assert.equal(total(s), 10_000);
});

test("aucune règle (état par défaut) : tout revient à IKA SÔ", () => {
  const s = computeSplit({ amount: 2_500, currency: "XOF" });
  assert.deepEqual(s.shares, []);
  assert.equal(s.platform, 2_500);
});

test("arrondi déterministe : unité inférieure pour chaque part, le reste va à IKA SÔ ; mêmes entrées → mêmes parts", () => {
  const rules = [pct("a", 3_333), pct("b", 3_333), pct("c", 3_333)];
  const s = computeSplit({ amount: 100, currency: "XOF", rules });
  assert.deepEqual(s.shares.map((x) => x.amount), [33, 33, 33]);
  assert.equal(s.platform, 1);
  assert.deepEqual(computeSplit({ amount: 100, currency: "XOF", rules: [...rules].reverse() }), s, "l'ordre de saisie ne change rien");
  for (const amount of [1, 7, 99, 1_001, 123_457, Number.MAX_SAFE_INTEGER]) assert.equal(total(computeSplit({ amount, currency: "XOF", rules })), amount);
});

test("montant fixe, plafond et seuil", () => {
  const s = computeSplit({ amount: 50_000, currency: "XOF", rules: [fixed("agence", 5_000), pct("partenaire", 5_000, { cap: 10_000, priority: 1 })] });
  assert.deepEqual(s.shares.map((x) => [x.beneficiary, x.amount, x.capped]), [["agence", 5_000, false], ["partenaire", 10_000, true]]);
  assert.equal(s.platform, 35_000);
  const low = computeSplit({ amount: 900, currency: "XOF", rules: [pct("partenaire", 1_000, { threshold: 1_000 })] });
  assert.deepEqual(low.shares, []);
  assert.equal(low.skipped[0].reason, "seuil non atteint");
  assert.equal(computeSplit({ amount: 1_000, currency: "XOF", rules: [pct("partenaire", 1_000, { threshold: 1_000 })] }).shares[0].amount, 100);
});

test("priorité : le total ne dépasse jamais le montant ; la règle de priorité basse est ramenée au reste", () => {
  const s = computeSplit({ amount: 10_000, currency: "XOF", rules: [pct("b", 6_000, { priority: 2 }), pct("a", 7_000, { priority: 1 })] });
  assert.deepEqual(s.shares.map((x) => [x.beneficiary, x.amount, x.truncated]), [["a", 7_000, false], ["b", 3_000, true]]);
  assert.equal(s.platform, 0);
  const f = computeSplit({ amount: 1_000, currency: "XOF", rules: [fixed("a", 800, "XOF", { priority: 1 }), fixed("b", 800, "XOF", { priority: 2 }), fixed("c", 10, "XOF", { priority: 3 })] });
  assert.deepEqual(f.shares.map((x) => x.amount), [800, 200]);
  assert.equal(f.skipped.at(-1).reason, "plus rien à répartir");
  assert.equal(total(f), 1_000);
});

test("conditions de déclenchement et devise", () => {
  const rules = [pct("p", 1_000, { conditions: { productCodes: ["PUB_PRO"], countries: ["ML"] } }), fixed("eur", 100, "EUR")];
  const yes = computeSplit({ amount: 10_000, currency: "XOF", rules, context: { productCode: "PUB_PRO", country: "ML" } });
  assert.deepEqual(yes.shares.map((x) => x.beneficiary), ["p"]);
  assert.equal(yes.skipped.find((x) => x.beneficiary === "eur").reason, "devise différente");
  const no = computeSplit({ amount: 10_000, currency: "XOF", rules, context: { productCode: "PUB_PRO", country: "SN" } });
  assert.deepEqual(no.shares, []);
  assert.throws(() => computeSplit({ amount: 10, currency: "XOF", rules: [pct("p", 1, { conditions: { inconnue: ["x"] } })] }), /condition inconnue/);
});

test("validation : règles et montants refusés nettement", () => {
  assert.match(ruleErrors(pct(PLATFORM, 100)).join(), /la plateforme ne reçoit pas de règle/);
  assert.match(ruleErrors(pct("p", BPS_MAX + 1)).join(), /points de base/);
  assert.match(ruleErrors(pct("p", 12.5)).join(), /points de base/);
  assert.match(ruleErrors(fixed("p", 100, "")).join(), /devise/);
  assert.match(ruleErrors({ beneficiary: "p", kind: "AUTRE" }).join(), /type inconnu/);
  assert.deepEqual(ruleErrors(pct("p", 4_000, { cap: 0, threshold: 0, priority: -1 })), []);
  assert.throws(() => computeSplit({ amount: 0, currency: "XOF" }), /entier positif/);
  assert.throws(() => computeSplit({ amount: 10.5, currency: "XOF" }), /entier positif/);
  assert.throws(() => computeSplit({ amount: Number.MAX_SAFE_INTEGER + 2, currency: "XOF" }), /entier positif/);
  assert.throws(() => computeSplit({ amount: 10, currency: "xof" }), /devise/);
  assert.throws(() => computeSplit({ amount: 10, currency: "XOF", rules: [pct("p", 1), pct("p", 2, { id: "autre" })] }), /en double/);
});

test("remboursement au prorata : reprises arrondies à l'unité inférieure, reste porté par IKA SÔ, somme = remboursement", () => {
  const s = computeSplit({ amount: 10_000, currency: "XOF", rules: [pct("partenaire", 4_000)] });
  const full = refundSplit(s, 10_000);
  assert.deepEqual(full.reversals, [{ beneficiary: "partenaire", amount: -4_000, ruleId: "r-partenaire" }]);
  assert.equal(full.platform, -6_000);
  const part = refundSplit(computeSplit({ amount: 100, currency: "XOF", rules: [pct("a", 3_333), pct("b", 3_333), pct("c", 3_333)] }), 50);
  assert.deepEqual(part.reversals.map((r) => r.amount), [-16, -16, -16]);
  assert.equal(part.platform, -2);
  assert.equal(part.platform + part.reversals.reduce((n, r) => n + r.amount, 0), -50);
  assert.throws(() => refundSplit(s, 10_001), /supérieur/);
  assert.throws(() => refundSplit(s, 0), /entier positif/);
});

// Correctifs de la revue de l'étape 1 (TASK-011, 30/11/2026).

test("conditions : clé inconnue ou valeurs non listées refusées dès la validation de la règle, quel que soit le contexte", () => {
  assert.match(ruleErrors(pct("p", 100, { conditions: { inconnue: ["x"] } })).join(), /condition inconnue : inconnue/);
  assert.match(ruleErrors(pct("p", 100, { conditions: { toString: ["x"] } })).join(), /condition inconnue : toString/, "une clé héritée de l'objet n'est pas une condition");
  assert.match(ruleErrors(pct("p", 100, { conditions: { countries: "ML" } })).join(), /liste de valeurs attendue/);
  assert.deepEqual(ruleErrors(pct("p", 100, { conditions: { productCodes: ["A"], modules: ["M"], countries: ["ML"], categories: ["C"] } })), []);
  // Une règle écartée par son seuil ne doit pas cacher une condition invalide : l'erreur ne dépend pas du déroulement du calcul.
  assert.throws(() => computeSplit({ amount: 500, currency: "XOF", rules: [pct("p", 100, { threshold: 1_000, conditions: { inconnue: ["x"] } })] }), /condition inconnue/);
});

test("ordre déterministe : départage binaire (identifiant puis bénéficiaire), indépendant de la langue du serveur", () => {
  const rule = (beneficiary) => ({ beneficiary, kind: "PERCENT", bps: 5_000 });
  const rules = [rule("b"), rule("C"), rule("a")]; // « b » et « B » seraient un doublon (casse ignorée, TASK-011 étape 3)
  const s = computeSplit({ amount: 1_000, currency: "XOF", rules });
  // Ordre des points de code : « C » (67) avant « a » (97) avant « b » (98) ; la troisième règle ne trouve plus rien à répartir.
  assert.deepEqual(s.shares.map((x) => [x.beneficiary, x.amount]), [["C", 500], ["a", 500]]);
  assert.equal(s.skipped[0].beneficiary, "b");
  assert.equal(s.platform, 0);
  assert.deepEqual(computeSplit({ amount: 1_000, currency: "XOF", rules: [...rules].reverse() }), s, "l'ordre de saisie ne change rien");
});

test("plafond nul : règle ignorée avec un motif explicite ; le motif « plus rien à répartir » reste réservé au reste épuisé", () => {
  const s = computeSplit({ amount: 1_000, currency: "XOF", rules: [pct("p", 5_000, { cap: 0 })] });
  assert.deepEqual(s.shares, []);
  assert.equal(s.skipped[0].reason, "plafond nul");
  assert.equal(s.platform, 1_000);
  const exhausted = computeSplit({ amount: 1_000, currency: "XOF", rules: [pct("a", 10_000, { priority: 1 }), pct("b", 5_000, { priority: 2, cap: 300 })] });
  assert.equal(exhausted.skipped[0].reason, "plus rien à répartir");
});

test("doublons de bénéficiaires détectés sans tenir compte de la casse ni des espaces (TASK-011 étape 3)", async () => {
  const { beneficiaryKey } = await import("../server/lib/split-rules.js");
  assert.equal(beneficiaryKey("  Agence  Une "), "AGENCE UNE");
  const r = (id, beneficiary) => ({ id, beneficiary, kind: "PERCENT", bps: 100 });
  assert.throws(() => computeSplit({ amount: 1000, currency: "XOF", rules: [r("a", "Agence-1"), r("b", " agence-1  ")] }), /en double/);
  assert.throws(() => computeSplit({ amount: 1000, currency: "XOF", rules: [r("a", "Agence  Une"), r("b", "agence une")] }), /en double/);
  assert.equal(computeSplit({ amount: 1000, currency: "XOF", rules: [r("a", "agence-1"), r("b", "agence-2")] }).shares.length, 2);
});
