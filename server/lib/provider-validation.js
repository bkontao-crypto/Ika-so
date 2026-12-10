/**
 * Validations partagées par les canaux sortants (SMS, WhatsApp) et les paiements.
 *
 * Objectif : refuser AVANT l'appel réseau ce qui serait de toute façon refusé par le
 * fournisseur, avec un message compréhensible. Un numéro mal formé ne doit jamais
 * consommer un crédit SMS ni produire une erreur technique opaque.
 */

import { normalizePhone } from "./rules.js";

/** Longueur maximale d'un SMS en un seul segment (GSM-7). Au-delà, le coût double. */
export const SMS_MAX_LENGTH = 160;
/** Longueur maximale d'un corps de message WhatsApp texte. */
export const WHATSAPP_MAX_LENGTH = 4096;

/**
 * Normalise un numéro pour un envoi international.
 * Renvoie { ok: true, e164, digits } ou { ok: false, reason }.
 * `digits` est la forme attendue par Meta / Infobip (sans « + »).
 */
export function normalizeRecipient(value) {
  if (value === null || value === undefined || String(value).trim() === "") {
    return { ok: false, reason: "Numéro de téléphone manquant." };
  }
  const e164 = normalizePhone(String(value));
  if (!e164) {
    return { ok: false, reason: "Numéro de téléphone invalide (format international attendu, par exemple +223 70 00 00 00)." };
  }
  return { ok: true, e164, digits: e164.replace(/^\+/, "") };
}

/**
 * Valide un corps de message.
 * @param {string} body
 * @param {{ max?: number, label?: string }} [options]
 */
export function validateMessageBody(body, { max = SMS_MAX_LENGTH, label = "Le message" } = {}) {
  const text = typeof body === "string" ? body : "";
  if (!text.trim()) return { ok: false, reason: `${label} est vide.` };
  if (text.length > max) {
    return { ok: false, reason: `${label} dépasse ${max} caractères (${text.length}).` };
  }
  return { ok: true, text };
}

/**
 * Valide un montant en francs CFA destiné à un agrégateur.
 * @param {number} amountXof
 * @param {{ multipleOf?: number, min?: number, max?: number }} [options]
 */
export function validateAmountXof(amountXof, { multipleOf = 1, min = 100, max = 5_000_000 } = {}) {
  const amount = Number(amountXof);
  if (!Number.isFinite(amount) || !Number.isInteger(amount)) {
    return { ok: false, reason: "Le montant doit être un nombre entier de francs CFA." };
  }
  if (amount < min) return { ok: false, reason: `Le montant minimum est de ${min} FCFA.` };
  if (amount > max) return { ok: false, reason: `Le montant maximum est de ${max} FCFA.` };
  if (multipleOf > 1 && amount % multipleOf !== 0) {
    return { ok: false, reason: `Le montant doit être un multiple de ${multipleOf} FCFA.` };
  }
  return { ok: true, amount };
}

/** Vrai si une chaîne ressemble à une URL https absolue. */
export const isHttpsUrl = (value) => {
  try {
    return new URL(String(value)).protocol === "https:";
  } catch {
    return false;
  }
};
