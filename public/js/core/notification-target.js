const CAMPAIGN_MODERATION_KINDS = new Set([
  "CAMPAIGN_REVIEW",
  "CAMPAIGN_APPEAL",
  "CAMPAIGN_APPEAL_ESCALATED",
]);

/** Route canonique des notifications de modération, y compris celles créées avant le correctif. */
export function notificationTarget(notification) {
  if (CAMPAIGN_MODERATION_KINDS.has(notification?.kind)) return "/owner.html#/campaigns";
  return typeof notification?.link === "string" ? notification.link : "";
}
