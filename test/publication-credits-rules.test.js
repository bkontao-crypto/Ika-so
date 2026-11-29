// Règles pures de la publication payante (Phase 3B) : quota gratuit, crédits donnés par une commande. Sans base de données.
import test from "node:test";
import assert from "node:assert/strict";
import { MAX_CREDITS_PER_ORDER, creditsFromItems, needsCredit } from "../server/lib/publication-credits.js";

test("needsCredit : plafond 0 ou absent = illimité, aucun crédit demandé", () => {
  assert.equal(needsCredit({ cap: 0, used: 50 }), false);
  assert.equal(needsCredit({ cap: undefined, used: 50 }), false);
  assert.equal(needsCredit({ cap: -3, used: 50 }), false);
  assert.equal(needsCredit({ cap: "abc", used: 50 }), false);
});

test("needsCredit : sous le plafond gratuit, pas de crédit ; au plafond, crédit demandé", () => {
  assert.equal(needsCredit({ cap: 3, used: 0 }), false);
  assert.equal(needsCredit({ cap: 3, used: 2 }), false);
  assert.equal(needsCredit({ cap: 3, used: 3 }), true);
  assert.equal(needsCredit({ cap: 3, used: 4 }), true);
});

test("needsCredit : les annonces déjà payées par crédit ne comptent pas dans le quota gratuit", () => {
  assert.equal(needsCredit({ cap: 2, used: 3, bonus: 1 }), true, "2 gratuites + 1 payée : une 4e annonce demande un crédit");
  assert.equal(needsCredit({ cap: 2, used: 2, bonus: 1 }), false, "1 gratuite + 1 payée : il reste une place gratuite");
  assert.equal(needsCredit({ cap: 2, used: 1, bonus: 5 }), false, "un bonus supérieur au total ne rend pas le quota négatif");
  assert.equal(needsCredit({ cap: 2, used: 2, bonus: -4 }), true, "un bonus négatif est ignoré");
});

test("creditsFromItems : une ligne = quantité × crédits de la durée figée", () => {
  assert.deepEqual(creditsFromItems([{ quantity: 3, duration_days: 30 }]), [{ count: 3, days: 30 }]);
  assert.deepEqual(creditsFromItems([{ quantity: 1, duration_days: 30 }, { quantity: 2, duration_days: 90 }]), [{ count: 1, days: 30 }, { count: 2, days: 90 }]);
});

test("creditsFromItems : refuse sans durée, quantité invalide, commande vide ou trop grande", () => {
  assert.throws(() => creditsFromItems([{ quantity: 1, duration_days: null }]), RangeError);
  assert.throws(() => creditsFromItems([{ quantity: 1, duration_days: 0 }]), RangeError);
  assert.throws(() => creditsFromItems([{ quantity: 1, duration_days: 4000 }]), RangeError);
  assert.throws(() => creditsFromItems([{ quantity: 0, duration_days: 30 }]), RangeError);
  assert.throws(() => creditsFromItems([{ quantity: 1.5, duration_days: 30 }]), RangeError);
  assert.throws(() => creditsFromItems([]), RangeError);
  assert.throws(() => creditsFromItems(undefined), RangeError);
  assert.throws(() => creditsFromItems([{ quantity: MAX_CREDITS_PER_ORDER + 1, duration_days: 30 }]), RangeError);
  assert.equal(creditsFromItems([{ quantity: MAX_CREDITS_PER_ORDER, duration_days: 30 }])[0].count, MAX_CREDITS_PER_ORDER);
});
