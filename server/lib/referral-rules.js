// Programme des apporteurs d'affaires (Phase 4, cahier d'ordonnance du 28/11/2026, §14) : règles PURES, sans base de données.
// Décisions du propriétaire (29/11/2026) : première livraison = « propriétaire apporté » et « agence cliente » ; le premier apporteur gagne ;
// validité d'une attribution par défaut 30 jours (réglable). Aucune commission multiniveau : la rémunération vient d'un résultat vérifiable (§14.6).
import { randomInt } from "node:crypto";

export const ACTIVITIES = Object.freeze({
  OWNER_REFERRED: "Propriétaire vérifié apporté",
  AGENCY_CLIENT: "Agence cliente apportée",
});
export const ACTIVITY_CODES = Object.freeze(Object.keys(ACTIVITIES));
export const PARTNER_STATUSES = Object.freeze(["PENDING", "ACTIVE", "SUSPENDED", "REJECTED"]);
export const ATTRIBUTION_STATUSES = Object.freeze(["ACTIVE", "EXPIRED", "CONTESTED", "CANCELLED"]);
export const COMMISSION_STATUSES = Object.freeze(["PENDING", "VALIDATED", "BLOCKED", "CANCELLED"]);

export const SETTINGS_KEY = "referral"; // réglage dans ika_superadmin_settings : { attributionDays }
export const ATTRIBUTION_DAYS_DEFAULT = 30;
export const ATTRIBUTION_DAYS_MAX = 365;
export const MAX_RATE_AMOUNT = 1_000_000_000;

// Alphabet sans caractères ambigus (0/O, 1/I) : le code est lu et recopié à la main.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE = /^[A-Z0-9]{6,12}$/;

/** Code de parrainage aléatoire (8 caractères). L'unicité est garantie par la base ; l'appelant réessaie en cas de collision. */
export function generateCode(length = 8) {
  let out = "";
  for (let i = 0; i < length; i += 1) out += ALPHABET[randomInt(ALPHABET.length)];
  return out;
}

/** Code saisi ou lu dans un lien : majuscules, espaces retirés ; null s'il est mal formé. */
export function normalizeCode(value) {
  const code = String(value ?? "").replace(/\s+/g, "").toUpperCase();
  return CODE.test(code) ? code : null;
}

/** Durée de validité (jours) lue dans le réglage ; toute valeur absente ou invalide vaut le défaut de 30 jours. */
export function attributionDays(setting) {
  const days = Number(setting?.attributionDays);
  return Number.isInteger(days) && days >= 1 && days <= ATTRIBUTION_DAYS_MAX ? days : ATTRIBUTION_DAYS_DEFAULT;
}

export function validUntil(now, days) {
  return new Date(new Date(now).getTime() + days * 86_400_000);
}

/**
 * Revendication d'un prospect par un apporteur. Le PREMIER apporteur gagne tant que son attribution est en cours et non expirée.
 *  - existing : attribution en cours du prospect ({ partnerId, status, validUntil }) ou null
 *  - partnerId / partnerUserId : l'apporteur qui revendique ; prospectUserId : le prospect
 * Résultat : { outcome, reason } avec outcome ∈ GRANTED | KEPT | REPLACED | REJECTED.
 */
export function resolveClaim({ existing = null, partnerId, partnerUserId, prospectUserId, now = new Date() } = {}) {
  if (!partnerId || !prospectUserId) return { outcome: "REJECTED", reason: "INVALID" };
  if (partnerUserId && partnerUserId === prospectUserId) return { outcome: "REJECTED", reason: "SELF" };
  if (!existing) return { outcome: "GRANTED", reason: null };
  const expired = new Date(existing.validUntil) <= new Date(now);
  if (existing.status === "CONTESTED") return { outcome: "REJECTED", reason: "CONTESTED" };
  if (existing.status !== "ACTIVE" || expired) return { outcome: "REPLACED", reason: null };
  if (existing.partnerId === partnerId) return { outcome: "KEPT", reason: null };
  return { outcome: "REJECTED", reason: "FIRST_WINS" };
}

/**
 * Une commission est-elle due pour cet apport ? Conditions cumulatives : attribution en cours, résultat survenu pendant sa validité,
 * activité connue, barème actif dans la devise du pays. Le montant est copié du barème (jamais lu depuis le navigateur).
 *  - attribution : { status, attributedAt, validUntil } ; occurredAt : date du résultat vérifiable ; rate : { amount, currency, active }
 */
export function commissionDue({ activity, attribution, occurredAt = new Date(), rate, currency } = {}) {
  if (!ACTIVITY_CODES.includes(activity)) return { due: false, reason: "ACTIVITY_UNKNOWN" };
  if (!attribution || attribution.status !== "ACTIVE") return { due: false, reason: "NO_ATTRIBUTION" };
  const at = new Date(occurredAt);
  if (Number.isNaN(at.getTime())) return { due: false, reason: "DATE_INVALID" };
  if (at < new Date(attribution.attributedAt) || at > new Date(attribution.validUntil)) return { due: false, reason: "OUTSIDE_VALIDITY" };
  if (!rate || rate.active !== true) return { due: false, reason: "RATE_INACTIVE" };
  if (!Number.isInteger(rate.amount) || rate.amount < 0 || rate.amount > MAX_RATE_AMOUNT) return { due: false, reason: "RATE_INVALID" };
  if (!currency || rate.currency !== currency) return { due: false, reason: "CURRENCY_MISMATCH" };
  return { due: true, reason: null, amount: rate.amount, currency: rate.currency };
}

/** Contrôle d'un barème saisi par le Superadmin. Retourne la liste des erreurs (vide = valide). */
export function rateErrors({ activity, country, currency, amount } = {}) {
  const errors = [];
  if (!ACTIVITY_CODES.includes(activity)) errors.push("Activité inconnue.");
  if (!/^[A-Z]{2}$/.test(String(country ?? ""))) errors.push("Pays invalide.");
  if (!/^[A-Z]{3}$/.test(String(currency ?? ""))) errors.push("Devise invalide.");
  if (!Number.isInteger(amount) || amount < 0 || amount > MAX_RATE_AMOUNT) errors.push("Montant invalide (entier dans la plus petite unité de la devise).");
  return errors;
}

// Commission : toujours décidée par l'équipe. Une commission validée peut encore être bloquée (fraude) tant qu'aucun versement n'existe (Phase 5).
export const COMMISSION_TRANSITIONS = Object.freeze({
  PENDING: Object.freeze(["VALIDATED", "BLOCKED", "CANCELLED"]),
  BLOCKED: Object.freeze(["PENDING", "VALIDATED", "CANCELLED"]),
  VALIDATED: Object.freeze(["BLOCKED"]),
  CANCELLED: Object.freeze(["PENDING"]),
});
export const canMoveCommission = (from, to) => (COMMISSION_TRANSITIONS[from] ?? []).includes(to);
