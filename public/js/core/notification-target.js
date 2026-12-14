const CAMPAIGN_MODERATION_KINDS = new Set([
  "CAMPAIGN_REVIEW",
  "CAMPAIGN_APPEAL",
  "CAMPAIGN_APPEAL_ESCALATED",
]);

/** Ouvre le dossier précis quand son identifiant est disponible ; les anciennes alertes ouvrent la file. */
export function notificationTarget(notification) {
  if (CAMPAIGN_MODERATION_KINDS.has(notification?.kind)) {
    const link = typeof notification?.link === "string" ? notification.link : "";
    const caseId = notification?.caseId ?? notification?.case_id
      ?? new URLSearchParams(link.split("?")[1] || "").get("case");
    return caseId
      ? `/owner.html#/campaigns?case=${encodeURIComponent(String(caseId))}`
      : "/owner.html#/campaigns";
  }
  return typeof notification?.link === "string" ? notification.link : "";
}
