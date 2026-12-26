// Monetization Manager : règle pure (cahier d'ordonnance du 28/11/2026, §3 et §29.1). Fermé par défaut, refus dès qu'une condition échoue.
import test from "node:test";
import assert from "node:assert/strict";
import { evaluate, normalizeConfig, productErrors, MODULE_CODES, LEGACY_MODULE } from "../server/lib/monetization-policy.js";
import { resolveCategories, CATEGORY_KEYS, PRO_OWNER_ROLE } from "../server/lib/account-category.js";

const NOW = new Date("2026-12-01T10:00:00Z");
const open = (over = {}) => ({
  enabled: true,
  modules: { PUBLICATION: true },
  categories: { PUBLICATION: { AGENCY: true } },
  countries: { PUBLICATION: { ML: true } },
  ...over,
});
const product = (over = {}) => ({ module: "PUBLICATION", active: true, country: "ML", currency: "XOF", pricingMode: "FIXED", amount: 2500, rateBp: null, durationDays: 30,
  categories: [], termsVersion: 0, validFrom: null, validUntil: null, ...over });
const ask = (over = {}) => evaluate({ config: open(), module: "PUBLICATION", categories: ["AGENCY"], country: "ML", product: product(), countryCurrency: "XOF", now: NOW, ...over });

test("douze modules, rattachement des parcours historiques", () => {
  assert.equal(MODULE_CODES.length, 12);
  assert.equal(new Set(MODULE_CODES).size, 12);
  assert.deepEqual(LEGACY_MODULE, { BOOST: "SPONSORED", PREMIUM: "SUBSCRIPTIONS" });
});

test("configuration absente, vide ou mal formée : tout est fermé", () => {
  for (const raw of [undefined, null, {}, [], "x", { enabled: "true" }, { enabled: 1 }, { modules: { PUBLICATION: "yes" } }]) {
    const c = normalizeConfig(raw);
    assert.equal(c.enabled, false);
    assert.ok(Object.values(c.modules).every((v) => v === false));
    assert.ok(Object.values(c.categories).every((m) => CATEGORY_KEYS.every((k) => m[k] === false)));
  }
  assert.equal(evaluate({ config: null, module: "PUBLICATION", categories: ["AGENCY"] }).reason, "GLOBAL_OFF");
});

test("chaque condition obligatoire refuse à elle seule", () => {
  assert.equal(ask().allowed, true);
  const cases = [
    [{ config: open({ enabled: false }) }, "GLOBAL_OFF"],
    [{ module: "INCONNU" }, "MODULE_UNKNOWN"],
    [{ config: open({ modules: { PUBLICATION: false } }) }, "MODULE_OFF"],
    [{ categories: ["STANDARD"] }, "CATEGORY_DENIED"],
    [{ categories: [] }, "CATEGORY_DENIED"],
    [{ product: product({ active: false }) }, "PRODUCT_INACTIVE"],
    [{ product: product({ module: "SPONSORED" }) }, "PRODUCT_MODULE"],
    [{ product: undefined }, "PRODUCT_MISSING"],
    [{ product: null }, "PRODUCT_MISSING"],
    [{ product: product({ validFrom: "2027-01-01" }) }, "OUT_OF_PERIOD"],
    [{ product: product({ validUntil: "2026-11-30" }) }, "OUT_OF_PERIOD"],
    [{ country: null }, "COUNTRY_MISSING"],
    [{ country: "SN" }, "COUNTRY_DENIED"],
    [{ config: open({ countries: {} }) }, "COUNTRY_DENIED"],
    [{ product: product({ categories: ["PREMIUM"] }) }, "CATEGORY_DENIED"],
    [{ product: product({ amount: -1 }) }, "PRICE_INVALID"],
    [{ product: product({ amount: 12.5 }) }, "PRICE_INVALID"],
    [{ product: product({ pricingMode: "PERCENT", rateBp: null }) }, "PRICE_INVALID"],
    [{ countryCurrency: "GNF" }, "CURRENCY_INVALID"],
    [{ countryCurrency: null }, "CURRENCY_INVALID"],
    [{ product: product({ termsVersion: 2 }), termsVersion: 1 }, "TERMS_REQUIRED"],
  ];
  for (const [over, reason] of cases) {
    const d = ask(over);
    assert.equal(d.allowed, false, reason);
    assert.equal(d.reason, reason);
    assert.ok(d.message);
  }
  assert.equal(ask({ product: product({ termsVersion: 2 }), termsVersion: 2 }).allowed, true);
  assert.equal(ask({ product: product({ categories: ["AGENCY"] }) }).allowed, true);
});

test("parcours historique (sans produit) : général + module + catégorie ; pays contrôlé seulement s'il est donné", () => {
  const cfg = { enabled: true, modules: { SPONSORED: true }, categories: { SPONSORED: { STANDARD: true } } };
  assert.equal(evaluate({ config: cfg, legacy: true, module: "SPONSORED", categories: ["STANDARD"] }).allowed, true);
  assert.equal(evaluate({ config: cfg, module: "SPONSORED", categories: ["STANDARD"] }).reason, "PRODUCT_MISSING", "sans produit, le parcours historique doit être déclaré");
  assert.equal(evaluate({ config: cfg, legacy: true, module: "SPONSORED", categories: ["STANDARD"], country: "ML" }).reason, "COUNTRY_DENIED");
  assert.equal(evaluate({ config: cfg, legacy: true, module: "SUBSCRIPTIONS", categories: ["STANDARD"] }).reason, "MODULE_OFF", "chaque parcours a son propre interrupteur");
  assert.equal(evaluate({ config: { ...cfg, enabled: false }, legacy: true, module: "SPONSORED", categories: ["STANDARD"] }).reason, "GLOBAL_OFF");
});

test("contrôle des produits du catalogue", () => {
  assert.deepEqual(productErrors(product()), []);
  const partnerBoost = product({ code: "PARTNER_BOOST_7D", module: "SPONSORED", pricingMode: "PER_PERIOD", durationDays: 7, amount: 0 });
  assert.ok(productErrors(partnerBoost).some((message) => message.includes("strictement positif")), "une formule partenaire ne peut pas être activée à 0 XOF");
  assert.deepEqual(productErrors({ ...partnerBoost, amount: 2500 }), [], "un tarif positif permet la configuration de la formule");
  assert.ok(productErrors(product({ currency: "xof" })).length);
  assert.ok(productErrors(product({ country: "MLI" })).length);
  assert.ok(productErrors(product({ pricingMode: "PER_PERIOD", durationDays: null })).length);
  assert.ok(productErrors(product({ categories: ["INCONNUE"] })).length);
  assert.ok(productErrors(product({ validFrom: "2027-01-02", validUntil: "2027-01-01" })).length);
  assert.deepEqual(productErrors(product({ pricingMode: "PERCENT", rateBp: 500, amount: 0 })), []);
  assert.ok(productErrors(product({ pricingMode: "PERCENT", rateBp: 10001 })).length);
});

test("catégories de comptes : une agence exige demande approuvée ET justificatif accepté", () => {
  assert.deepEqual(resolveCategories({}), ["STANDARD"]);
  assert.deepEqual(resolveCategories({ advertiser: true }), ["ADVERTISER"]);
  // TASK-019 : la catégorie Agence vient du type réel du compte (account_type), pas du libellé affiché.
  assert.deepEqual(resolveCategories({ accountType: "AGENCY", displayRole: "Agence immobilière", advertiser: true, agencyApproved: true, agencyVerified: true }), ["AGENCY"]);
  assert.deepEqual(resolveCategories({ displayRole: "Agence immobilière", advertiser: true }), ["ADVERTISER"], "le libellé seul ne donne plus la catégorie Agence");
  assert.deepEqual(resolveCategories({ displayRole: "Agence immobilière" }), ["STANDARD"], "libellé sans demande approuvée : compte standard");
  assert.deepEqual(resolveCategories({ accountType: "OWNER", advertiser: true }), ["ADVERTISER"], "le type Propriétaire n'ouvre pas la catégorie Agence");

  // Option C : déclarer le rôle Agence ne suffit pas ; sans demande annonceur approuvée, le compte reste standard.
  assert.deepEqual(resolveCategories({ displayRole: "Agence immobilière" }), ["STANDARD"], "déclaration seule");
  // Une demande approuvée donne au plus les droits généraux d'annonceur tant que le justificatif n'est pas accepté.
  assert.deepEqual(resolveCategories({ displayRole: "Agence immobilière", advertiser: true }), ["ADVERTISER"], "demande Agence approuvée, justificatif absent");
  assert.deepEqual(resolveCategories({ displayRole: "Agence immobilière", advertiser: true, agencyApproved: true }), ["ADVERTISER"], "approbation seule sans justificatif");
  assert.deepEqual(resolveCategories({ displayRole: "Agence immobilière", advertiser: true, agencyVerified: true }), ["ADVERTISER"], "justificatif accepté sans demande Agence approuvée");
  assert.deepEqual(resolveCategories({ accountType: "AGENCY", displayRole: "Agence immobilière", advertiser: true, agencyApproved: true, agencyVerified: true }), ["AGENCY"], "type Agence, approbation et justificatif accepté");
  assert.deepEqual(resolveCategories({ displayRole: PRO_OWNER_ROLE, advertiser: true }), ["PRO_OWNER"]);
  assert.deepEqual(resolveCategories({ displayRole: "Démarcheur mandaté", advertiser: true }), ["ADVERTISER"]);
  assert.deepEqual(resolveCategories({ premiumUntil: "2027-01-01", staffRole: "ADMIN" }, NOW), ["STANDARD", "PREMIUM", "ADMIN"]);
  assert.deepEqual(resolveCategories({ premiumUntil: "2026-01-01" }, NOW), ["STANDARD"], "Premium expiré");
  assert.ok(CATEGORY_KEYS.includes("PRO_OWNER"));
});
