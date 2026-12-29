// Service WhatsApp Business Cloud API (Meta) — E07
// Configuration attendue dans config :
//   whatsapp: { token, phoneNumberId, verifyToken, appSecret, apiVersion = "v21.0" }
//
// Toutes les requêtes passent par le client HTTP commun : délai maximal garanti (avant, une
// requête bloquée figeait la réponse du serveur), erreurs réseau traduites en message lisible,
// et validation du destinataire AVANT l'appel (un numéro mal formé ne part jamais chez Meta).

import { createHmac, timingSafeEqual } from "node:crypto";
import { request, ProviderError, PROVIDER_CODES } from "../lib/http-client.js";
import { normalizeRecipient, validateMessageBody, WHATSAPP_MAX_LENGTH } from "../lib/provider-validation.js";

const NOT_CONFIGURED = "WhatsApp Business non configuré (token / phoneNumberId manquants).";

/** Raison d'un refus de Meta, en texte écrit par nous (le message brut de Meta n'est jamais repris). */
function refusalReason(status, metaCode) {
  if (status === 401 || metaCode === 190) return "Le jeton d'accès Meta est expiré ou invalide : remplacez WHATSAPP_TOKEN sur le serveur";
  if (metaCode === 131030) return "Ce numéro n'est pas dans la liste autorisée par Meta (131030)";
  if (metaCode === 131047) return "Le contact n'a pas écrit depuis plus de 24 heures : un modèle approuvé est obligatoire (131047)";
  if (status === 403 || metaCode === 10 || metaCode === 200) return "Le jeton Meta n'a pas l'autorisation d'envoyer des messages";
  if (metaCode) return `Meta a refusé la demande (code ${metaCode})`;
  return null;
}

export function createWhatsApp({ config, logger = console, fetchImpl = (...args) => fetch(...args) }) {
  const wa = config?.whatsapp || {};
  const base = `https://graph.facebook.com/${wa.apiVersion || "v21.0"}`;

  async function call(path, { method = "GET", body } = {}) {
    if (!wa.token || !wa.phoneNumberId) {
      const error = new ProviderError(PROVIDER_CODES.NOT_CONFIGURED, NOT_CONFIGURED, { provider: "whatsapp" });
      error.status = 503;
      throw error;
    }
    const url = path.startsWith("http") ? path : `${base}/${path}`;
    let metaCode = null; // code d'erreur numérique de Meta, lu sur une réponse en échec
    const watchedFetch = async (...args) => {
      const response = await fetchImpl(...args);
      if (!response.ok && typeof response.clone === "function") {
        const payload = await response.clone().json().catch(() => null);
        metaCode = Number(payload?.error?.code) || null;
      }
      return response;
    };
    try {
      const { data } = await request(url, {
        method,
        headers: { Authorization: `Bearer ${wa.token}`, "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
        timeoutMs: 15_000,
        retries: method === "GET" ? 2 : 0, // un envoi n'est jamais rejoué
        provider: "whatsapp",
        fetchImpl: watchedFetch,
      });
      return data;
    } catch (error) {
      // Le message Meta est utile en journal, jamais montré tel quel au visiteur.
      logger.error?.("whatsapp_api_echec", { code: error?.code ?? "UNKNOWN", status: error?.status ?? null, metaCode });
      const wrapped = new ProviderError(
        error?.code ?? PROVIDER_CODES.NETWORK,
        error?.code === PROVIDER_CODES.TIMEOUT
          ? "WhatsApp ne répond pas. Réessayez dans un instant."
          : refusalReason(error?.status, metaCode) ?? "Envoi WhatsApp impossible. Réessayez dans un instant.",
        { status: error?.status ?? null, provider: "whatsapp", cause: error },
      );
      wrapped.status = error?.status ?? 502;
      // Un 401 de Meta ne doit pas être pris par le site pour une session expirée.
      if (wrapped.status === 401) wrapped.status = 502;
      throw wrapped;
    }
  }

  /** Valide le destinataire ; lève une erreur lisible sans appel réseau. */
  function recipient(to) {
    const r = normalizeRecipient(to);
    if (!r.ok) {
      const error = new ProviderError("WHATSAPP_INVALID_RECIPIENT", r.reason, { provider: "whatsapp" });
      error.status = 400;
      throw error;
    }
    return r.digits;
  }

  return {
    isConfigured() {
      return Boolean(wa.token && wa.phoneNumberId);
    },

    /**
     * Modèles de message du compte WhatsApp Business (API Meta : {waba-id}/message_templates).
     * Exige `config.whatsapp.businessAccountId` ; renvoie { data: [{ name, status, language, ... }] }.
     */
    async listTemplates() {
      if (!wa.businessAccountId) {
        const err = new Error("Identifiant du compte WhatsApp Business manquant (WHATSAPP_BUSINESS_ACCOUNT_ID).");
        err.status = 503;
        throw err;
      }
      return call(`${wa.businessAccountId}/message_templates?fields=name,status,language,category&limit=100`);
    },

    async sendText(to, text) {
      const digits = recipient(to);
      const message = validateMessageBody(text, { max: WHATSAPP_MAX_LENGTH, label: "Le message WhatsApp" });
      if (!message.ok) {
        const error = new ProviderError("WHATSAPP_INVALID_BODY", message.reason, { provider: "whatsapp" });
        error.status = 400;
        throw error;
      }
      return call(`${wa.phoneNumberId}/messages`, {
        method: "POST",
        body: {
          messaging_product: "whatsapp",
          to: digits,
          type: "text",
          text: { body: message.text },
        },
      });
    },

    async sendTemplate(to, templateName, language = "fr", components = []) {
      const digits = recipient(to);
      if (!templateName || !String(templateName).trim()) {
        const error = new ProviderError("WHATSAPP_TEMPLATE_MISSING", "Aucun modèle WhatsApp approuvé n'est configuré pour ce message.", { provider: "whatsapp" });
        error.status = 503;
        throw error;
      }
      return call(`${wa.phoneNumberId}/messages`, {
        method: "POST",
        body: {
          messaging_product: "whatsapp",
          to: digits,
          type: "template",
          template: {
            name: String(templateName),
            language: { code: String(language || "fr") },
            components: Array.isArray(components) ? components : [],
          },
        },
      });
    },

    /** "ok" | "invalid" | "not_configured" : HMAC-SHA256 du texte brut avec le secret d'application Meta. */
    verifySignature(rawBody, header) {
      if (!wa.appSecret) return "not_configured";
      const m = /^sha256=([0-9a-f]{64})$/i.exec(String(header ?? ""));
      if (!m || typeof rawBody !== "string") return "invalid";
      const expected = createHmac("sha256", wa.appSecret).update(rawBody, "utf8").digest();
      const given = Buffer.from(m[1], "hex");
      return given.length === expected.length && timingSafeEqual(given, expected) ? "ok" : "invalid";
    },

    // Vérification du webhook (GET)
    verifyWebhook(mode, token, challenge) {
      if (mode === "subscribe" && wa.verifyToken && token === wa.verifyToken) {
        return challenge;
      }
      return null;
    },

    // Traitement basique d'un webhook entrant
    parseIncoming(body) {
      const messages = [];
      const entries = body?.entry || [];
      for (const entry of entries) {
        for (const change of entry.changes || []) {
          const value = change.value || {};
          for (const msg of value.messages || []) {
            messages.push({
              from: msg.from,
              id: msg.id,
              timestamp: msg.timestamp,
              type: msg.type,
              text: msg.text?.body || null,
              raw: msg,
            });
          }
        }
      }
      return messages;
    },
  };
}
