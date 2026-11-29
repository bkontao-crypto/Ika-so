// Règles pures du programme des apporteurs d'affaires (Phase 4, cahier §14 ; décisions du propriétaire du 29/11/2026).
// Aucun accès base : testable sans PostgreSQL.
import { randomBytes } from "node:crypto";

export const REFERRAL_KEY = "referral";
export const PROSPECT_TYPES = Object.freeze(["OWNER", "BUYER", "TENANT", "AGENCY"]);
export const PAYOUT_METHODS = Object.freeze(["MOBILE_MONEY", "BANK_TRANSFER", "CASH"]);
export const DEFAULT_RULES = "Le partenaire est rémunéré uniquement pour une prestation réelle ou un résultat commercial vérifiable, selon le barème en vigueur. "
  + "Aucune rémunération n'est due pour le recrutement d'un autre partenaire. Une attribution n'est valable que pendant la durée affichée. "
  + "Toute commission est vérifiée et validée par l'équipe de la plateforme ; elle peut être bloquée en cas de doute ou de fraude. Les contacts des prospects ne sont jamais revendus.";

/** Réglages du programme : jamais de valeur inattendue ; 90 jours par défaut (décision du 29/11). */
export function normalizeSettings(raw) {
  const v = raw && typeof raw === "object" ? raw : {};
  const days = Number(v.attributionDays);
  const version = Number(v.rulesVersion);
  return {
    attributionDays: Number.isInteger(days) && days >= 1 && days <= 730 ? days : 90,
    rulesVersion: Number.isInteger(version) && version >= 1 ? version : 1,
    rulesText: typeof v.rulesText === "string" && v.rulesText.trim().length >= 20 ? v.rulesText.slice(0, 5000) : DEFAULT_RULES,
  };
}

/**
 * Règle de priorité déterministe (décision du 29/11 : premier apporteur). `existing` : attributions du même prospect.
 * Renvoie { decision: "SAME" | "ACTIVE" | "REJECTED", holder } ; `holder` = attribution qui l'emporte.
 */
export function decidePriority(existing, partnerId, now = new Date()) {
  const alive = existing
    .filter((a) => a.status === "ACTIVE" && new Date(a.expiresAt) > now)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt) || String(a.id).localeCompare(String(b.id)));
  const first = alive[0];
  if (!first) return { decision: "ACTIVE", holder: null };
  if (first.partnerId === partnerId) return { decision: "SAME", holder: first };
  return { decision: "REJECTED", holder: first };
}

// Commission : potentielle → validée / bloquée / refusée (toujours par l'équipe). Une commission validée peut encore être bloquée
// (fraude découverte) tant qu'aucun paiement n'existe (Phase 5). Une contestation acceptée remet une commission refusée ou bloquée à l'étude.
export const COMMISSION_TRANSITIONS = Object.freeze({
  PENDING: ["VALIDATED", "BLOCKED", "REJECTED"],
  BLOCKED: ["VALIDATED", "REJECTED", "PENDING"],
  REJECTED: ["PENDING"],
  VALIDATED: ["BLOCKED"],
});
export const canMoveCommission = (from, to) => (COMMISSION_TRANSITIONS[from] ?? []).includes(to);

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sans 0/O ni 1/I : lisible et dictable au téléphone
/** Code de parrainage aléatoire (8 caractères). */
export function makeCode(bytes = randomBytes(8)) {
  return Array.from(bytes.subarray(0, 8), (b) => ALPHABET[b % ALPHABET.length]).join("");
}
export const isCode = (v) => typeof v === "string" && /^[A-Z0-9]{6,12}$/.test(v);
