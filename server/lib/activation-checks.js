// Contrôles réels d'activation (feuille de route §3.3 : « la seule présence d'une variable
// d'environnement ne suffit pas à afficher Prêt »).
//
// Chaque contrôle renvoie un objet normalisé :
//   { id, ok, status, detail }
//   status : "ok" | "missing" | "invalid" | "unavailable" | "unverified"
//
// Règles de sécurité :
//  - une clé de vérification ne lève jamais : un contrôle en échec devient un état, jamais une erreur 500 ;
//  - aucun secret n'est renvoyé, seulement « présent / absent / invalide » ;
//  - la plupart des contrôles sont locaux (configuration + base). Un contrôle qui interrogerait un
//    fournisseur externe est marqué `external: true` et n'est PAS exécuté automatiquement : il reste
//    « non vérifié » tant qu'un opérateur ne l'a pas lancé explicitement. Aucune opération réelle
//    (envoi, paiement, transaction) n'est déclenchée par ce module.

import { emailConfigured, smsConfigured } from "../config.js";

/** Tables minimales qu'une capacité doit trouver pour fonctionner. */
const REQUIRED_TABLES = Object.freeze({
  comments: ["ika_comments"],
  reviews: ["ika_reviews"],
  messaging: ["ika_threads", "ika_messages"],
  crm: ["ika_crm_leads"],
  premium: ["ika_offers", "ika_profiles"],
  starBadge: ["ika_star_requests", "ika_profiles"],
  securityLog: ["ika_security_log"],
});

const normalize = (id, status, detail) => ({ id, ok: status === "ok", status, detail: detail ?? null });

export function createHealthChecks({ db, config }) {
  /** Vérifie l'accès à la base (une requête triviale). */
  async function dbCheck() {
    try {
      await db.query("select 1");
      return normalize("db", "ok", "Base de données joignable.");
    } catch (error) {
      return normalize("db", "unavailable", "Base de données injoignable.");
    }
  }

  /** Vérifie la présence des tables (lecture du catalogue, jamais d'écriture). */
  async function tablesCheck(names) {
    if (!names?.length) return normalize("tables", "unverified", "Aucune table attendue pour cette capacité.");
    try {
      const rows = await db.query(
        "select table_name from information_schema.tables where table_schema = 'public' and table_name = any($1::text[])",
        [names]
      );
      const found = new Set(rows.map((r) => r.table_name));
      const missing = names.filter((n) => !found.has(n));
      if (missing.length) return normalize("tables", "missing", `Tables absentes : ${missing.join(", ")}.`);
      return normalize("tables", "ok", `${names.length} table(s) présente(s).`);
    } catch {
      return normalize("tables", "unavailable", "Catalogue de la base illisible.");
    }
  }

  /** Fournisseur de paiement déclaré et reconnu. */
  function paymentProviderCheck() {
    const provider = String(config?.payments?.provider ?? "").toLowerCase();
    if (!provider) return normalize("payment_provider", "missing", "Aucun fournisseur déclaré (PAYMENT_PROVIDER vide).");
    if (!["fake", "cinetpay", "paydunya"].includes(provider)) return normalize("payment_provider", "invalid", `Fournisseur « ${provider} » non pris en charge.`);
    if (provider === "fake" && config?.production) return normalize("payment_provider", "invalid", "Fournisseur de démonstration interdit en production.");
    if (provider === "cinetpay" && !(config?.payments?.cinetpay?.apiKey && config?.payments?.cinetpay?.siteId)) {
      return normalize("payment_provider", "missing", "CinetPay déclaré mais clé API ou identifiant de site absent.");
    }
    if (provider === "paydunya" && !(config?.payments?.paydunya?.masterKey && config?.payments?.paydunya?.privateKey && config?.payments?.paydunya?.token)) {
      return normalize("payment_provider", "missing", "PayDunya déclaré mais clé, clé privée ou jeton absent.");
    }
    return normalize("payment_provider", "ok", `Fournisseur « ${provider} » déclaré et complet.`);
  }

  /** Secret de signature des notifications : présent, jamais renvoyé. */
  function paymentSecretCheck() {
    const provider = String(config?.payments?.provider ?? "").toLowerCase();
    if (!provider) return normalize("payment_secret", "missing", "Aucun fournisseur : aucun secret attendu.");
    if (provider === "fake") return normalize("payment_secret", "ok", "Fournisseur de démonstration : pas de secret requis.");
    if (!config?.payments?.webhookSecret) return normalize("payment_secret", "missing", "Secret de webhook absent.");
    if (String(config.payments.webhookSecret).length < 16) return normalize("payment_secret", "invalid", "Secret de webhook trop court (16 caractères au moins).");
    return normalize("payment_secret", "ok", "Secret de webhook présent.");
  }

  /** Adresse publique HTTPS (retour de paiement et notifications). */
  function publicUrlCheck() {
    const url = String(config?.publicUrl ?? "");
    if (!url) return normalize("https_public_url", "missing", "PUBLIC_URL absent.");
    if (!url.startsWith("https://")) return normalize("https_public_url", "invalid", "PUBLIC_URL doit être en HTTPS.");
    return normalize("https_public_url", "ok", "Adresse publique HTTPS déclarée.");
  }

  function whatsappTokenCheck() {
    const w = config?.whatsapp ?? {};
    return w.token ? normalize("whatsapp_token", "ok", "Jeton WhatsApp présent.") : normalize("whatsapp_token", "missing", "Jeton WhatsApp absent.");
  }
  function whatsappPhoneCheck() {
    const w = config?.whatsapp ?? {};
    return w.phoneNumberId ? normalize("whatsapp_phone", "ok", "Numéro d'expédition présent.") : normalize("whatsapp_phone", "missing", "Identifiant du numéro absent.");
  }
  function whatsappTemplateCheck() {
    const w = config?.whatsapp ?? {};
    return w.templatePremium ? normalize("whatsapp_template", "ok", "Modèle Premium approuvé déclaré.") : normalize("whatsapp_template", "missing", "Modèle de message Premium absent.");
  }

  function analyticsEnvCheck() {
    return config?.analytics?.enabled === false
      ? normalize("analytics_env", "invalid", "Collecte coupée par ANALYTICS_ENABLED=false chez l'hébergeur.")
      : normalize("analytics_env", "ok", "Collecte autorisée par l'environnement.");
  }

  /** Réglages métier (règles officielles) : la table doit répondre. */
  async function rulesSettingCheck() {
    try {
      await db.query("select 1 from ika_superadmin_settings limit 1");
      return normalize("rules_setting", "ok", "Réglages officiels lisibles.");
    } catch {
      return normalize("rules_setting", "unavailable", "Réglages officiels illisibles.");
    }
  }

  /** Fournisseurs de canal : présence de configuration seulement, aucun envoi. */
  const channelChecks = () => ({
    sms: smsConfigured(config) ? normalize("sms", "ok", "Fournisseur SMS configuré (envoi non testé).") : normalize("sms", "missing", "Fournisseur SMS non configuré."),
    email: emailConfigured(config) ? normalize("email", "ok", "Fournisseur e-mail configuré (envoi non testé).") : normalize("email", "missing", "Fournisseur e-mail non configuré."),
  });

  /**
   * Exécute la liste de contrôles demandée par une capacité.
   * `extra` porte les contrôles dépendant de la capacité (tables).
   */
  async function run(ids, { tables = [] } = {}) {
    const results = [];
    for (const id of ids ?? []) {
      try {
        if (id === "db") results.push(await dbCheck());
        else if (id === "tables") results.push(await tablesCheck(tables));
        else if (id === "payment_provider") results.push(paymentProviderCheck());
        else if (id === "payment_secret") results.push(paymentSecretCheck());
        else if (id === "https_public_url") results.push(publicUrlCheck());
        else if (id === "whatsapp_token") results.push(whatsappTokenCheck());
        else if (id === "whatsapp_phone") results.push(whatsappPhoneCheck());
        else if (id === "whatsapp_template") results.push(whatsappTemplateCheck());
        else if (id === "analytics_env") results.push(analyticsEnvCheck());
        else if (id === "rules_setting") results.push(await rulesSettingCheck());
        else results.push(normalize(id, "unverified", "Contrôle non implémenté."));
      } catch {
        results.push(normalize(id, "unavailable", "Contrôle impossible à exécuter."));
      }
    }
    return results;
  }

  return { run, requiredTables: (id) => REQUIRED_TABLES[id] ?? [], channelChecks };
}
