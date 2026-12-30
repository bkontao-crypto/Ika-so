// Monetization Manager — règle d'autorisation pure (cahier d'ordonnance du 28/11/2026, §3).
// Principe : FERMÉ PAR DÉFAUT. Seul un `true` explicite ouvre ; tout ce qui est absent, inconnu ou mal formé refuse.
// Contrairement à server/lib/modules.js (ouvert par défaut), ce mécanisme ne connaît aucune valeur de repli permissive.
import { CATEGORY_KEYS } from "./account-category.js";

export const MONETIZATION_KEY = "monetization"; // réglage global dans ika_superadmin_settings : { enabled: true } pour ouvrir

/** Les douze sources de revenus. L'ordre est celui du cahier. */
export const MODULES = Object.freeze([
  { code: "PUBLICATION", label: "Publication payante des annonces", description: "Formules de publication (classique, professionnelle, Premium) au-delà du parcours gratuit." },
  { code: "SUBSCRIPTIONS", label: "Abonnements professionnels", description: "Abonnements des agences et achat en ligne du Premium existant." },
  { code: "SPONSORED", label: "Annonces sponsorisées", description: "Mise en avant payante, dont l'achat en ligne de la mise à la une existante." },
  { code: "RENTAL_COMMISSION", label: "Commissions sur les locations", description: "Commission sur une location conclue et validée grâce à la plateforme." },
  { code: "SALE_COMMISSION", label: "Commissions sur les ventes", description: "Commission sur une vente déclarée, vérifiée et validée." },
  { code: "LEADS", label: "Contacts qualifiés", description: "Accès payant à des demandes immobilières, avec consentement du demandeur." },
  { code: "VERIFICATION", label: "Vérification des biens et des propriétaires", description: "Vérifications d'identité, documentaires, d'agence ou inspections payantes." },
  { code: "PAID_VISITS", label: "Visites payantes", description: "Organisation ou accompagnement de visites, avec information préalable." },
  { code: "ADVERTISING", label: "Publicité commerciale", description: "Bannières d'entreprises, validées avant diffusion et signalées comme publicité." },
  { code: "PRO_SERVICES", label: "Services professionnels", description: "Photographie, vidéo, rédaction, estimation, accompagnement…" },
  { code: "REFERRAL", label: "Programme des apporteurs d'affaires", description: "Rémunération de résultats commerciaux vérifiables, sans commission multiniveau." },
  { code: "PROPERTY_MANAGEMENT", label: "Gestion immobilière professionnelle", description: "Outil de gestion de biens, locataires, contrats et échéances (suivi déclaratif)." },
]);
export const MODULE_CODES = Object.freeze(MODULES.map((m) => m.code));

/** Parcours payants existants rattachés à un module (décision A du 28/11/2026). */
export const LEGACY_MODULE = Object.freeze({ BOOST: "SPONSORED", PREMIUM: "SUBSCRIPTIONS" });

export const PRICING_MODES = Object.freeze(["FIXED", "PER_PERIOD", "PERCENT"]);
export const MAX_AMOUNT = 1_000_000_000; // plus petite unité de la devise
export const COUNTRY = /^[A-Z]{2}$/;
export const CURRENCY = /^[A-Z]{3}$/;

export const REASONS = Object.freeze({
  GLOBAL_OFF: "La monétisation de la plateforme n'est pas activée.",
  MODULE_UNKNOWN: "Service payant inconnu.",
  MODULE_OFF: "Ce service payant n'est pas activé.",
  CATEGORY_DENIED: "Ce service payant n'est pas ouvert à votre type de compte.",
  COUNTRY_MISSING: "Pays non précisé pour ce service payant.",
  COUNTRY_DENIED: "Ce service payant n'est pas ouvert dans ce pays.",
  PRODUCT_MISSING: "Produit commercial introuvable.",
  PRODUCT_INACTIVE: "Ce produit commercial n'est pas activé.",
  PRODUCT_MODULE: "Ce produit n'appartient pas à ce service.",
  OUT_OF_PERIOD: "Ce produit n'est pas disponible à cette date.",
  PRICE_INVALID: "Tarif non configuré ou invalide.",
  CURRENCY_INVALID: "Devise non valide pour ce pays.",
  TERMS_REQUIRED: "Les conditions commerciales doivent être acceptées.",
});

const isTrue = (v) => v === true;
const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});

/** Lecture tolérante de la configuration : ne lève jamais ; tout ce qui n'est pas `true` vaut fermé. */
export function normalizeConfig(raw) {
  const v = obj(raw);
  const modules = obj(v.modules); const cats = obj(v.categories); const countries = obj(v.countries);
  return {
    enabled: isTrue(v.enabled),
    modules: Object.fromEntries(MODULE_CODES.map((c) => [c, isTrue(modules[c])])),
    categories: Object.fromEntries(MODULE_CODES.map((c) => [c, Object.fromEntries(CATEGORY_KEYS.map((k) => [k, isTrue(obj(cats[c])[k])]))])),
    countries: Object.fromEntries(MODULE_CODES.map((c) => [c, Object.fromEntries(Object.entries(obj(countries[c])).filter(([cc]) => COUNTRY.test(cc)).map(([cc, on]) => [cc, isTrue(on)]))])),
  };
}

/** Contrôle d'un produit du catalogue (configuration tarifaire valide). Retourne la liste des erreurs. */
export function productErrors(p) {
  const e = [];
  if (!p || typeof p !== "object") return ["Produit invalide."];
  if (!MODULE_CODES.includes(p.module)) e.push("Module inconnu.");
  if (!PRICING_MODES.includes(p.pricingMode)) e.push("Mode de tarification inconnu.");
  if (!COUNTRY.test(String(p.country ?? ""))) e.push("Pays invalide.");
  if (!CURRENCY.test(String(p.currency ?? ""))) e.push("Devise invalide.");
  if (p.pricingMode === "PERCENT") {
    if (!Number.isInteger(p.rateBp) || p.rateBp < 1 || p.rateBp > 10_000) e.push("Taux invalide (1 à 10 000 points de base).");
  } else if (!Number.isInteger(p.amount) || p.amount < 0 || p.amount > MAX_AMOUNT) e.push("Prix invalide (entier dans la plus petite unité de la devise).");
  if (p.module === "SPONSORED" && String(p.code ?? "").startsWith("PARTNER_BOOST_") && Number(p.amount) <= 0) {
    e.push("Un tarif strictement positif doit être configuré avant d'activer une formule de mise en avant professionnelle.");
  }
  if (p.pricingMode === "PER_PERIOD" && !(Number.isInteger(p.durationDays) && p.durationDays > 0)) e.push("Durée obligatoire pour un prix par période.");
  if (p.durationDays != null && !(Number.isInteger(p.durationDays) && p.durationDays > 0 && p.durationDays <= 3660)) e.push("Durée invalide.");
  if (!Array.isArray(p.categories) || p.categories.some((k) => !CATEGORY_KEYS.includes(k))) e.push("Catégories de comptes invalides.");
  if (p.validFrom && p.validUntil && new Date(p.validFrom) >= new Date(p.validUntil)) e.push("Période de validité incohérente.");
  return e;
}

const deny = (code) => ({ allowed: false, reason: code, message: REASONS[code] });

/**
 * Décision d'autorisation d'un service payant. Toutes les conditions applicables doivent être remplies.
 * @param {object} a
 *  - config : configuration normalisée (normalizeConfig)
 *  - module : code du module
 *  - categories : catégories du compte (resolveCategories)
 *  - country : pays concerné (obligatoire pour un produit du catalogue)
 *  - product : produit du catalogue (obligatoire, sauf parcours historique)
 *  - legacy : true pour un parcours historique BOOST/PREMIUM (prix contrôlé par payments.js) ; à déclarer explicitement
 *  - countryCurrency : devise du pays (ika_countries)
 *  - termsVersion : version des conditions acceptée par l'utilisateur
 *  - now : date de la décision
 */
export function evaluate({ config, module, categories = [], country = null, product = null, legacy = false, countryCurrency = null, termsVersion = null, now = new Date() } = {}) {
  const c = normalizeConfig(config);
  if (!c.enabled) return deny("GLOBAL_OFF");
  if (!MODULE_CODES.includes(module)) return deny("MODULE_UNKNOWN");
  if (!c.modules[module]) return deny("MODULE_OFF");
  const cats = Array.isArray(categories) ? categories : [];
  if (!cats.some((k) => c.categories[module][k] === true)) return deny("CATEGORY_DENIED");
  if (legacy === true) {
    // Parcours historique : le pays n'est contrôlé que s'il est fourni.
    if (country != null && c.countries[module][country] !== true) return deny("COUNTRY_DENIED");
    return { allowed: true, reason: null, message: null };
  }
  if (!product || typeof product !== "object") return deny("PRODUCT_MISSING");
  if (product.module !== module) return deny("PRODUCT_MODULE");
  if (product.active !== true) return deny("PRODUCT_INACTIVE");
  if (product.validFrom && new Date(product.validFrom) > now) return deny("OUT_OF_PERIOD");
  if (product.validUntil && new Date(product.validUntil) <= now) return deny("OUT_OF_PERIOD");
  if (!country) return deny("COUNTRY_MISSING");
  if (product.country !== country || c.countries[module][country] !== true) return deny("COUNTRY_DENIED");
  if (Array.isArray(product.categories) && product.categories.length && !cats.some((k) => product.categories.includes(k))) return deny("CATEGORY_DENIED");
  if (productErrors(product).length) return deny("PRICE_INVALID");
  if (!countryCurrency || product.currency !== countryCurrency) return deny("CURRENCY_INVALID");
  if (Number.isInteger(product.termsVersion) && product.termsVersion > 0 && termsVersion !== product.termsVersion) return deny("TERMS_REQUIRED");
  return { allowed: true, reason: null, message: null };
}
