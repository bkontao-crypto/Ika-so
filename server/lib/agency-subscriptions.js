// TASK-016 — règles pures des abonnements agences et de la rotation sponsoring.
// Aucune dépendance à la base : les services et tests PostgreSQL pourront réutiliser ces règles.
// Les prix ci-dessous sont des valeurs initiales INDICATIVES, modifiables par le Superadmin.
export const AGENCY_PLAN_CODES = Object.freeze(["STANDARD", "PROFESSIONNELLE", "ENTREPRISE"]);
export const AGENCY_PLAN_DEFAULTS = Object.freeze([
  Object.freeze({ code: "STANDARD", label: "Standard", monthlyPriceXof: 5000, rank: 1 }),
  Object.freeze({ code: "PROFESSIONNELLE", label: "Professionnelle", monthlyPriceXof: 15000, rank: 2 }),
  Object.freeze({ code: "ENTREPRISE", label: "Entreprise", monthlyPriceXof: 30000, rank: 3 }),
]);
export const AGENCY_DURATIONS_MONTHS = Object.freeze([1, 3, 6, 12]);
export const AGENCY_WARNING_DAYS = 7;
export const AGENCY_GRACE_DAYS = 3;
export const AGENCY_SUBSCRIPTION_STATUSES = Object.freeze(["SCHEDULED", "ACTIVE", "EXPIRING", "GRACE", "SUSPENDED", "CANCELLED"]);
export const SPONSORSHIP_DURATIONS_DAYS = Object.freeze([3, 7, 15, 30]);
export const SPONSORSHIP_DEFAULT_PRICES_XOF = Object.freeze({ 3: 1000, 7: 2000, 15: 3500, 30: 5000 });
export const SPONSORSHIP_PLACEMENTS = Object.freeze(["HOMEPAGE", "CITY", "NEIGHBORHOOD", "CATEGORY", "RECOMMENDATIONS"]);

const DAY_MS = 86_400_000;
const safeDate = (value, label) => {
  const date = value instanceof Date ? new Date(value.getTime()) : new Date(value);
  if (!Number.isFinite(date.getTime())) throw new TypeError(`${label} invalide.`);
  return date;
};
const safeMoney = (value, label = "Prix") => {
  const amount = Number(value);
  if (!Number.isSafeInteger(amount) || amount < 0) throw new RangeError(`${label} : montant entier positif ou nul attendu.`);
  return amount;
};

export function agencySubscriptionStatus({ startsAt, endsAt, status = "ACTIVE", now = new Date(), warningDays = AGENCY_WARNING_DAYS, graceDays = AGENCY_GRACE_DAYS } = {}) {
  if (status === "CANCELLED") return "CANCELLED";
  if (!["SCHEDULED", "ACTIVE", "EXPIRING", "GRACE", "SUSPENDED"].includes(status)) throw new TypeError("Statut d'abonnement inconnu.");
  const current = safeDate(now, "Date courante").getTime();
  const start = startsAt == null ? null : safeDate(startsAt, "Date de début").getTime();
  const end = safeDate(endsAt, "Date de fin").getTime();
  if (!Number.isInteger(warningDays) || warningDays < 0 || !Number.isInteger(graceDays) || graceDays < 0) throw new RangeError("Délais d'abonnement invalides.");
  if (start !== null && current < start) return "SCHEDULED";
  if (current >= end + graceDays * DAY_MS) return "SUSPENDED";
  if (current >= end) return "GRACE";
  if (end - current <= warningDays * DAY_MS) return "EXPIRING";
  return "ACTIVE";
}

/** Un changement de formule est bloqué tant que l'échéance contractuelle n'est pas atteinte.
 * La période de grâce commence après l'expiration et ne prolonge donc pas le blocage du changement.
 */
export function agencyPlanChangeAllowed({ currentEndsAt = null, now = new Date() } = {}) {
  if (currentEndsAt == null) return true;
  return safeDate(currentEndsAt, "Date de fin actuelle").getTime() <= safeDate(now, "Date courante").getTime();
}

export function agencySubscriptionAllowsBenefits(status) {
  return ["ACTIVE", "EXPIRING", "GRACE"].includes(status);
}

export function agencySubscriptionPrice(monthlyPriceXof, months) {
  if (!AGENCY_DURATIONS_MONTHS.includes(Number(months))) throw new RangeError("Durée d'abonnement non autorisée.");
  const total = safeMoney(monthlyPriceXof) * Number(months);
  if (!Number.isSafeInteger(total)) throw new RangeError("Prix total trop élevé.");
  return total;
}

export function sponsorshipPrice(durationDays, priceByDuration = SPONSORSHIP_DEFAULT_PRICES_XOF) {
  const days = Number(durationDays);
  if (!SPONSORSHIP_DURATIONS_DAYS.includes(days)) throw new RangeError("Durée de sponsoring non autorisée.");
  return safeMoney(priceByDuration?.[days], "Prix du sponsoring");
}

export function addUtcMonths(value, months) {
  if (!AGENCY_DURATIONS_MONTHS.includes(Number(months))) throw new RangeError("Durée d'abonnement non autorisée.");
  const date = safeDate(value, "Date de renouvellement");
  const day = date.getUTCDate();
  const targetMonth = date.getUTCMonth() + Number(months);
  const first = new Date(Date.UTC(date.getUTCFullYear(), targetMonth, 1, date.getUTCHours(), date.getUTCMinutes(), date.getUTCSeconds(), date.getUTCMilliseconds()));
  const lastDay = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  first.setUTCDate(Math.min(day, lastDay));
  return first;
}

export function renewedAgencyEnd({ currentEndsAt = null, now = new Date(), months } = {}) {
  const current = safeDate(now, "Date courante");
  const existing = currentEndsAt == null ? null : safeDate(currentEndsAt, "Date de fin actuelle");
  const base = existing && existing > current ? existing : current;
  return addUtcMonths(base, months);
}

/** Vérifie une progression générique sans imposer de quotas ou de fonctionnalités non encore chiffrés.
 * Les valeurs numériques ne peuvent pas diminuer ; un avantage booléen activé ne peut pas disparaître.
 */
export function assertProgressiveAgencyBenefits(plans) {
  if (!Array.isArray(plans) || plans.length !== AGENCY_PLAN_CODES.length) throw new TypeError("Les trois formules agence sont obligatoires.");
  const ordered = [...plans].sort((a, b) => Number(a.rank) - Number(b.rank));
  if (ordered.map((p) => p.code).join("|") !== AGENCY_PLAN_CODES.join("|")) throw new TypeError("Ordre des formules agence invalide.");
  for (let i = 1; i < ordered.length; i += 1) {
    const lower = ordered[i - 1].benefits ?? {};
    const higher = ordered[i].benefits ?? {};
    for (const [key, value] of Object.entries(lower)) {
      const next = higher[key];
      if (typeof value === "number" && (!Number.isFinite(next) || next < value)) throw new RangeError(`Avantage non progressif : ${key}.`);
      if (typeof value === "boolean" && value && next !== true) throw new RangeError(`Avantage non progressif : ${key}.`);
      if (typeof value !== "number" && typeof value !== "boolean") throw new TypeError(`Type d'avantage non pris en charge : ${key}.`);
    }
  }
  return true;
}

/** Sélection déterministe parmi les campagnes éligibles ayant le moins d'impressions.
 * L'égalité des impressions prime ; la date et l'identifiant ne départagent que les égalités.
 */
export function nextFairSponsorshipCampaign(campaigns = []) {
  const eligible = campaigns.filter((c) => c && c.eligible === true);
  for (const c of eligible) {
    if (typeof c.id !== "string" || !c.id.trim()) throw new TypeError("Identifiant de campagne obligatoire.");
    if (!Number.isSafeInteger(c.impressions) || c.impressions < 0) throw new RangeError("Compteur d'impressions invalide.");
  }
  eligible.sort((a, b) => {
    const lastA = a.lastShownAt == null ? "" : String(a.lastShownAt);
    const lastB = b.lastShownAt == null ? "" : String(b.lastShownAt);
    return a.impressions - b.impressions || lastA.localeCompare(lastB) || a.id.localeCompare(b.id);
  });
  return eligible[0] ?? null;
}

export function incrementSponsorshipImpressions(current) {
  if (!Number.isSafeInteger(current) || current < 0 || current === Number.MAX_SAFE_INTEGER) throw new RangeError("Compteur d'impressions invalide.");
  return current + 1;
}
