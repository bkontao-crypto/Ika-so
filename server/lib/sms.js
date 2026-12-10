/**
 * Envoi de SMS. Un fournisseur = une fonction (numéro, texte). Choisi par SMS_PROVIDER ; aucun n'est actif par défaut.
 *
 * ⚠ Ces adaptateurs sont écrits d'après la documentation publique et testés avec un faux réseau :
 * jamais exécutés contre le vrai service. Premier essai réel à faire avec un numéro à vous
 * (voir docs/fournisseurs.md).
 *
 * Toute panne (réseau, délai dépassé, refus du fournisseur) devient une erreur au message
 * unique et lisible : le détail technique reste dans `error.cause`, jamais dans le texte
 * montré à l'utilisateur, et jamais une clé n'y apparaît.
 */
import { request, ProviderError, PROVIDER_CODES } from "./http-client.js";
import { normalizeRecipient, validateMessageBody, SMS_MAX_LENGTH } from "./provider-validation.js";
import { smsConfigured } from "../config.js";

const FAIL = "Envoi du SMS impossible. Réessayez dans un instant.";

/** Enveloppe une erreur quelconque en message utilisateur stable, en gardant la cause. */
function asSendFailure(error) {
  const wrapped = new Error(FAIL);
  wrapped.code = error?.code ?? PROVIDER_CODES.NETWORK;
  wrapped.cause = error;
  return wrapped;
}

/** Vérifie le destinataire et le texte AVANT tout appel réseau (aucun crédit consommé). */
function prepare(to, body) {
  const recipient = normalizeRecipient(to);
  if (!recipient.ok) {
    const error = new Error(recipient.reason);
    error.code = "SMS_INVALID_RECIPIENT";
    throw error;
  }
  const message = validateMessageBody(body, { max: SMS_MAX_LENGTH, label: "Le SMS" });
  if (!message.ok) {
    const error = new Error(message.reason);
    error.code = "SMS_INVALID_BODY";
    throw error;
  }
  return { digits: recipient.digits, text: message.text };
}

export function createTwilioSender(config, fetchImpl = fetch) {
  return async function sendSms(to, body) {
    const { accountSid, authToken, from } = config.sms;
    const { digits, text } = prepare(to, body);
    try {
      await request(
        `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(accountSid)}/Messages.json`,
        {
          method: "POST",
          headers: {
            Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString("base64")}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: new URLSearchParams({ To: `+${digits}`, From: from, Body: text }).toString(),
          timeoutMs: 10_000,
          retries: 0, // un envoi n'est jamais rejoué : risque de double facturation
          expectJson: false,
          provider: "twilio",
          fetchImpl,
        },
      );
    } catch (error) {
      throw asSendFailure(error);
    }
  };
}

// Infobip : POST {baseUrl}/sms/2/text/advanced, en-tête « Authorization: App <clé> ».
// Groupes de statut refusés : 2 (non livrable), 4 (expiré), 5 (rejeté).
export function createInfobipSender(config, fetchImpl = fetch) {
  return async function sendSms(to, body) {
    const { infobipBaseUrl, infobipApiKey, infobipFrom } = config.sms;
    const { digits, text } = prepare(to, body);
    let data;
    try {
      ({ data } = await request(`${infobipBaseUrl}/sms/2/text/advanced`, {
        method: "POST",
        headers: { Authorization: `App ${infobipApiKey}`, "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ messages: [{ from: infobipFrom, destinations: [{ to: digits }], text }] }),
        timeoutMs: 10_000,
        retries: 0,
        provider: "infobip",
        fetchImpl,
      }));
    } catch (error) {
      throw asSendFailure(error);
    }
    const group = data?.messages?.[0]?.status?.groupId;
    if ([2, 4, 5].includes(group)) {
      const error = new Error(FAIL);
      error.code = PROVIDER_CODES.REJECTED;
      throw error;
    }
  };
}

/**
 * Choisit l'envoi SMS selon SMS_PROVIDER.
 * Sans fournisseur COMPLET (toutes ses clés), une fonction qui refuse : aucun numéro n'est vérifié.
 * Le contrôle porte sur la configuration entière, pas seulement sur le nom du fournisseur —
 * sinon un `SMS_PROVIDER=twilio` à moitié renseigné produirait un échec technique opaque.
 */
export function createSmsSender(config, fetchImpl = fetch) {
  if (!smsConfigured(config)) {
    return async () => {
      const error = new Error("SMS non configuré.");
      error.code = PROVIDER_CODES.NOT_CONFIGURED;
      throw error;
    };
  }
  if (config.sms.provider === "twilio") return createTwilioSender(config, fetchImpl);
  if (config.sms.provider === "infobip") return createInfobipSender(config, fetchImpl);
  return async () => {
    const error = new Error("SMS non configuré.");
    error.code = PROVIDER_CODES.NOT_CONFIGURED;
    throw error;
  };
}

export { FAIL as SMS_FAILURE_MESSAGE };
