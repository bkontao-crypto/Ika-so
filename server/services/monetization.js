// Monetization Manager (cahier d'ordonnance du 28/11/2026, §3 et §16) : intermédiaire obligatoire entre les fonctionnalités
// et la facturation. Il ne remplace pas payments.js : il décide si un service payant peut être commandé, et à quel prix (lu en base).
// Fermé par défaut à tous les niveaux. Toute activation exige une confirmation explicite et est inscrite au journal.
import { randomUUID } from "node:crypto";
import { badRequest, conflict, forbidden, notFound } from "../lib/errors.js";
import { CATEGORY_HINTS, CATEGORY_KEYS, CATEGORY_LABELS, resolveCategories } from "../lib/account-category.js";
import { COUNTRY, LEGACY_MODULE, MODULE_CODES, MONETIZATION_KEY, evaluate, normalizeConfig, productErrors } from "../lib/monetization-policy.js";

const ACTION = "MONETIZATION_CHANGE";
const PRODUCT_ACTION = "COMMERCIAL_PRODUCT_CHANGE";
const iso = (d) => (d instanceof Date ? d.toISOString() : d ?? null);
const str = (v, max) => String(v ?? "").trim().slice(0, max);
const intOrNull = (v) => (v === null || v === undefined || v === "" ? null : Number(v));

export const productView = (r) => ({
  id: r.id, code: r.code, name: r.name, description: r.description, module: r.module_code, categories: r.categories ?? [],
  country: r.country_code, currency: r.currency, pricingMode: r.pricing_mode, amount: Number(r.amount), rateBp: r.rate_bp, durationDays: r.duration_days,
  quantity: r.quantity, conditions: r.conditions, termsVersion: r.terms_version, active: r.active === true,
  validFrom: iso(r.valid_from), validUntil: iso(r.valid_until), legacyOfferCode: r.legacy_offer_code, updatedAt: iso(r.updated_at),
});

export function createMonetization({ db, accounts, superadminSettings, moderationAudit, now = () => new Date() }) {
  /** Configuration complète, lue à chaque contrôle (aucun cache : une coupure est immédiate). */
  async function config() {
    const [global, modules, cats, countries] = await Promise.all([
      superadminSettings.get(MONETIZATION_KEY),
      db.query("select code, enabled from ika_monetization_modules"),
      db.query("select module_code, category, enabled from ika_monetization_account_rules"),
      db.query("select module_code, country_code, enabled from ika_monetization_country_rules"),
    ]);
    const raw = { enabled: global?.enabled, modules: {}, categories: {}, countries: {} };
    for (const m of modules) raw.modules[m.code] = m.enabled;
    for (const r of cats) (raw.categories[r.module_code] ??= {})[r.category] = r.enabled;
    for (const r of countries) (raw.countries[r.module_code] ??= {})[r.country_code] = r.enabled;
    return normalizeConfig(raw);
  }

  async function categoriesOf(userId) {
    const [p] = await db.query(
      `select p.staff_role, p.display_role, p.account_type, p.premium_until, p.agency_verified_at,
              exists (select 1 from ika_advertiser_applications a where a.user_id = p.user_id and a.status = 'APPROVED') as advertiser,
              coalesce((select a.status = 'APPROVED' from ika_advertiser_applications a where a.user_id = p.user_id and a.type = 'AGENCE' order by a.created_at desc limit 1), false) as agency_approved,
              exists (select 1 from ika_referral_partners r where r.user_id = p.user_id and r.status = 'ACTIVE') as partner
         from ika_profiles p where p.user_id = $1`, [userId]);
    if (!p) return [];
    return resolveCategories({
      staffRole: p.staff_role,
      displayRole: p.display_role,
      accountType: p.account_type,
      premiumUntil: p.premium_until,
      advertiser: p.advertiser === true,
      agencyApproved: p.agency_approved === true,
      agencyVerified: Boolean(p.agency_verified_at),
      partner: p.partner === true,
    }, now());
  }

  async function productByCode(code) {
    const [r] = await db.query("select * from ika_commercial_products where code = $1", [str(code, 40)]);
    return r ? productView(r) : null;
  }

  /**
   * Décision complète pour un compte. `productCode` absent : parcours historique (module seul).
   * Renvoie { allowed, reason, message, product } — le prix renvoyé vient exclusivement de la base.
   */
  async function check(userId, { module, productCode = null, country = null, termsVersion = null } = {}) {
    const cfg = await config();
    const categories = await categoriesOf(userId);
    let product = null; let countryCurrency = null;
    if (productCode !== null) {
      product = await productByCode(productCode);
      if (!product) return { allowed: false, reason: "PRODUCT_MISSING", message: "Produit commercial introuvable.", product: null };
      const [c] = await db.query("select currency, active from ika_countries where code = $1", [product.country]);
      countryCurrency = c?.active ? c.currency : null;
    }
    const decision = evaluate({ config: cfg, module, categories, country, product, legacy: productCode === null, countryCurrency, termsVersion, now: now() });
    return { ...decision, product: decision.allowed ? product : null };
  }

  async function assertAllowed(userId, request) {
    const d = await check(userId, request);
    if (!d.allowed) throw forbidden(d.message);
    return d;
  }

  async function log(actorId, targetId, details, action = ACTION) {
    await moderationAudit.log(actorId, { action, targetType: "monetization", targetId, details });
  }

  const requireConfirm = (enabled, confirm) => { if (enabled === true && confirm !== true) throw badRequest("Activation : une confirmation explicite est obligatoire."); };
  const requireBool = (v) => { if (typeof v !== "boolean") throw badRequest("Indiquez enabled : true ou false."); };
  const requireModule = (code) => { if (!MODULE_CODES.includes(code)) throw notFound("Module inconnu."); };

  return {
    config,
    categoriesOf,
    check,
    assertAllowed,

    /** Produits activables par un compte donné : les mêmes règles serveur que la commande sont appliquées à chaque ligne. */
    async availableProducts(userId, { module, country = null, prefix = null } = {}) {
      if (!MODULE_CODES.includes(module)) throw badRequest("Module inconnu.");
      if (country && !COUNTRY.test(String(country))) throw badRequest("Pays invalide.");
      const rows = await db.query(
        `select code, country_code, terms_version from ika_commercial_products
          where module_code = $1 and active = true
            and ($2::char(2) is null or country_code = $2)
            and ($3::text is null or code like $3 || '%')
          order by duration_days nulls last, amount, code`,
        [module, country, prefix],
      );
      const products = [];
      for (const row of rows) {
        const decision = await check(userId, { module, productCode: row.code, country: row.country_code, termsVersion: row.terms_version });
        if (decision.allowed && decision.product) products.push(decision.product);
      }
      return products;
    },

    /**
     * Interrupteurs seuls (général, module, catégorie du compte), sans produit ni prix : sert à utiliser un droit DÉJÀ acheté
     * (crédit de publication). Un achat passe toujours par check(), produit et pays compris.
     */
    async moduleOpen(userId, module) {
      return evaluate({ config: await config(), module, categories: await categoriesOf(userId), legacy: true }).allowed;
    },

    /** Parcours historiques (mise à la une, Premium) : décision A — soumis à l'interrupteur général ET à leur module propre. */
    async legacyOpen(kind) {
      const cfg = await config();
      const module = LEGACY_MODULE[kind];
      return cfg.enabled && Boolean(module) && cfg.modules[module] === true;
    },
    async assertLegacy(userId, kind) {
      const module = LEGACY_MODULE[kind];
      if (!module) throw forbidden("Service payant inconnu.");
      return assertAllowed(userId, { module });
    },

    /** Écran « Configuration de la monétisation » : tout l'état, sans valeur secrète. */
    async overview(actorId) {
      await accounts.requirePermission(actorId, "economie.modules");
      const [cfg, modules, countries, history] = await Promise.all([
        config(),
        db.query("select code, label, description, enabled, enabled_at from ika_monetization_modules order by sort"),
        db.query("select code, name, currency, active from ika_countries order by active desc, name"),
        db.query(`select a.target_id, a.details, a.created_at, p.full_name from ika_moderation_audit a left join ika_profiles p on p.user_id = a.actor_id
                   where a.action in ($1, $2) order by a.created_at desc limit 50`, [ACTION, PRODUCT_ACTION]),
      ]);
      const [{ n: products }] = await db.query("select count(*)::int as n from ika_commercial_products");
      return {
        enabled: cfg.enabled,
        categories: CATEGORY_KEYS.map((k) => ({ key: k, label: CATEGORY_LABELS[k], hint: CATEGORY_HINTS[k] })),
        countries: countries.map((c) => ({ code: c.code, name: c.name, currency: c.currency, active: c.active })),
        modules: modules.map((m) => ({ code: m.code, label: m.label, description: m.description, enabled: m.enabled === true, enabledAt: iso(m.enabled_at),
          categories: cfg.categories[m.code], countries: cfg.countries[m.code] })),
        products,
        history: history.map((h) => ({ target: h.target_id, details: h.details, at: iso(h.created_at), by: h.full_name ?? "Compte supprimé" })),
      };
    },

    async setGlobal(actorId, { enabled, confirm } = {}) {
      await accounts.requirePermission(actorId, "economie.modules");
      requireBool(enabled); requireConfirm(enabled, confirm);
      const before = (await config()).enabled;
      if (before === enabled) return { enabled, changed: false };
      const current = (await superadminSettings.get(MONETIZATION_KEY)) ?? {};
      await superadminSettings.set(actorId, MONETIZATION_KEY, { ...current, enabled });
      await log(actorId, "GLOBAL", { from: before, to: enabled });
      return { enabled, changed: true };
    },

    async setModule(actorId, code, { enabled, confirm } = {}) {
      await accounts.requirePermission(actorId, "economie.modules");
      requireModule(code); requireBool(enabled); requireConfirm(enabled, confirm);
      const rows = await db.query(
        `update ika_monetization_modules set enabled = $2, updated_by = $3, updated_at = now(), enabled_at = case when $2 then now() else enabled_at end
          where code = $1 and enabled <> $2 returning code`, [code, enabled, actorId]);
      if (rows[0]) await log(actorId, code, { to: enabled });
      return { code, enabled, changed: Boolean(rows[0]) };
    },

    async setCategory(actorId, code, category, { enabled, confirm } = {}) {
      await accounts.requirePermission(actorId, "economie.modules");
      requireModule(code); requireBool(enabled); requireConfirm(enabled, confirm);
      if (!CATEGORY_KEYS.includes(category)) throw notFound("Catégorie inconnue.");
      const rows = await db.query(
        `insert into ika_monetization_account_rules (module_code, category, enabled, updated_by) values ($1, $2, $3, $4)
         on conflict (module_code, category) do update set enabled = excluded.enabled, updated_by = excluded.updated_by, updated_at = now()
           where ika_monetization_account_rules.enabled <> excluded.enabled returning module_code`, [code, category, enabled, actorId]);
      if (rows[0]) await log(actorId, `${code}:${category}`, { to: enabled });
      return { code, category, enabled, changed: Boolean(rows[0]) };
    },

    async setCountry(actorId, code, country, { enabled, confirm } = {}) {
      await accounts.requirePermission(actorId, "economie.modules");
      requireModule(code); requireBool(enabled); requireConfirm(enabled, confirm);
      if (!COUNTRY.test(country)) throw badRequest("Pays invalide.");
      const [c] = await db.query("select code from ika_countries where code = $1", [country]);
      if (!c) throw notFound("Pays inconnu.");
      const rows = await db.query(
        `insert into ika_monetization_country_rules (module_code, country_code, enabled, updated_by) values ($1, $2, $3, $4)
         on conflict (module_code, country_code) do update set enabled = excluded.enabled, updated_by = excluded.updated_by, updated_at = now()
           where ika_monetization_country_rules.enabled <> excluded.enabled returning module_code`, [code, country, enabled, actorId]);
      if (rows[0]) await log(actorId, `${code}:${country}`, { to: enabled });
      return { code, country, enabled, changed: Boolean(rows[0]) };
    },

    /* ---------------- Catalogue commercial ---------------- */

    async products(actorId, { module = null } = {}) {
      await accounts.requirePermission(actorId, "economie.produits");
      const rows = module && MODULE_CODES.includes(module)
        ? await db.query("select * from ika_commercial_products where module_code = $1 order by country_code, code", [module])
        : await db.query("select * from ika_commercial_products order by module_code, country_code, code");
      return rows.map(productView);
    },

    /**
     * Création ou modification d'un produit. Un produit est TOUJOURS enregistré inactif à la création ;
     * l'activation passe par setProductActive (confirmation). Changer un prix exige « economie.tarifs ».
     */
    async saveProduct(actorId, input = {}) {
      await accounts.requirePermission(actorId, "economie.produits");
      const code = str(input.code, 40).toUpperCase();
      const draft = {
        module: str(input.module, 40), pricingMode: str(input.pricingMode, 20), country: str(input.country, 2).toUpperCase(), currency: str(input.currency, 3).toUpperCase(),
        amount: Number(input.amount ?? 0), rateBp: intOrNull(input.rateBp), durationDays: intOrNull(input.durationDays),
        categories: Array.isArray(input.categories) ? [...new Set(input.categories.map((k) => str(k, 20)))] : [],
        validFrom: input.validFrom || null, validUntil: input.validUntil || null,
      };
      const errors = productErrors(draft);
      if (!/^[A-Z0-9_]{3,40}$/.test(code)) errors.push("Code invalide (lettres majuscules, chiffres, « _ »).");
      const name = str(input.name, 80);
      if (name.length < 2) errors.push("Nom obligatoire.");
      const quantity = intOrNull(input.quantity);
      if (quantity !== null && !(Number.isInteger(quantity) && quantity > 0 && quantity <= 1000)) errors.push("Quantité invalide.");
      if (errors.length) throw badRequest(errors.join(" "));
      const [country] = await db.query("select currency from ika_countries where code = $1", [draft.country]);
      if (!country) throw badRequest("Pays inconnu.");
      if (country.currency !== draft.currency) throw badRequest(`La devise de ce pays est ${country.currency}.`);
      const conditions = str(input.conditions, 4000);
      const description = str(input.description, 500);
      return db.transaction(async (tx) => {
        const [before] = await tx.query("select * from ika_commercial_products where code = $1 for update", [code]);
        const priceChanged = !before || Number(before.amount) !== draft.amount || before.rate_bp !== draft.rateBp || before.pricing_mode !== draft.pricingMode || before.currency !== draft.currency;
        if (priceChanged) await accounts.requirePermission(actorId, "economie.tarifs");
        // Nouvelle version des conditions dès que leur texte change : les acceptations antérieures ne valent plus.
        const termsVersion = !conditions ? 0 : !before ? 1 : before.conditions === conditions ? before.terms_version : before.terms_version + 1;
        const params = [code, name, description, draft.module, draft.categories, draft.country, draft.currency, draft.pricingMode, draft.amount, draft.rateBp,
          draft.durationDays, quantity, conditions, termsVersion, draft.validFrom, draft.validUntil, actorId];
        let row;
        if (before) {
          [row] = await tx.query(
            `update ika_commercial_products set name = $2, description = $3, module_code = $4, categories = $5, country_code = $6, currency = $7, pricing_mode = $8,
                    amount = $9, rate_bp = $10, duration_days = $11, quantity = $12, conditions = $13, terms_version = $14, valid_from = $15, valid_until = $16,
                    updated_by = $17, updated_at = now()
              where code = $1 returning *`, params);
        } else {
          [row] = await tx.query(
            `insert into ika_commercial_products (code, name, description, module_code, categories, country_code, currency, pricing_mode, amount, rate_bp,
                    duration_days, quantity, conditions, terms_version, valid_from, valid_until, created_by, updated_by, id, active)
             values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$17,$18,false) returning *`, [...params, `prd_${randomUUID()}`]);
        }
        await moderationAudit.log(actorId, { action: PRODUCT_ACTION, targetType: "commercial_product", targetId: code,
          details: { created: !before, amount: draft.amount, rateBp: draft.rateBp, currency: draft.currency, priceChanged } });
        return productView(row);
      });
    },

    async setProductActive(actorId, code, { active, confirm } = {}) {
      await accounts.requirePermission(actorId, "economie.produits");
      if (typeof active !== "boolean") throw badRequest("Indiquez active : true ou false.");
      if (active && confirm !== true) throw badRequest("Activation : une confirmation explicite est obligatoire.");
      const p = await productByCode(code);
      if (!p) throw notFound("Produit introuvable.");
      if (active && productErrors(p).length) throw conflict("Configuration tarifaire invalide : activation impossible.");
      const rows = await db.query("update ika_commercial_products set active = $2, updated_by = $3, updated_at = now() where code = $1 and active <> $2 returning code", [p.code, active, actorId]);
      if (rows[0]) await moderationAudit.log(actorId, { action: PRODUCT_ACTION, targetType: "commercial_product", targetId: p.code, details: { active } });
      return { code: p.code, active, changed: Boolean(rows[0]) };
    },

    /** Contrôle « à blanc » pour un compte donné (Superadmin) : explique pourquoi un service serait refusé. */
    async simulate(actorId, userId, request) {
      await accounts.requirePermission(actorId, "economie.modules");
      const d = await check(str(userId, 80), request);
      return { allowed: d.allowed, reason: d.reason, message: d.message, categories: await categoriesOf(str(userId, 80)) };
    },
  };
}
