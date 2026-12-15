const CAMPAIGN_MODERATION_KINDS = new Set([
  "CAMPAIGN_REVIEW",
  "CAMPAIGN_APPEAL",
  "CAMPAIGN_APPEAL_ESCALATED",
]);
// Alertes adressées à la personne qui a déposé la campagne.
const CAMPAIGN_ADVERTISER_KINDS = new Set([
  "CAMPAIGN_SUBMITTED",
  "CAMPAIGN_RESUBMITTED",
  "CAMPAIGN_DECISION",
  "CAMPAIGN_APPEAL_DECISION",
]);
const STAFF_ROLES = new Set(["MODERATOR", "ADMIN", "SUPERADMIN"]);

const caseIdOf = (notification) => {
  const link = typeof notification?.link === "string" ? notification.link : "";
  return notification?.caseId ?? notification?.case_id ?? new URLSearchParams(link.split("?")[1] || "").get("case");
};
const staffQueue = (caseId) => (caseId
  ? `/owner.html#/campaigns?case=${encodeURIComponent(String(caseId))}`
  : "/owner.html#/campaigns");

/**
 * Destination d'une alerte de la Boîte.
 * - Alertes de modération : le dossier précis quand son identifiant est connu, sinon la file.
 * - Alertes « campagne » reçues par le déposant : le personnel (modérateur, administrateur, Superadmin) ouvre le centre
 *   d'administration des campagnes ; un annonceur ouvre le suivi de sa propre campagne. Les anciennes alertes (lien « #/ »)
 *   suivent la même règle.
 */
export function notificationTarget(notification, { staffRole = null } = {}) {
  if (CAMPAIGN_MODERATION_KINDS.has(notification?.kind)) return staffQueue(caseIdOf(notification));
  if (CAMPAIGN_ADVERTISER_KINDS.has(notification?.kind)) {
    const caseId = caseIdOf(notification);
    if (STAFF_ROLES.has(staffRole)) return staffQueue(caseId);
    return caseId ? `#/mes-campagnes-publicitaires?case=${encodeURIComponent(String(caseId))}` : "#/mes-campagnes-publicitaires";
  }
  return typeof notification?.link === "string" ? notification.link : "";
}
