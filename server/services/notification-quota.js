/**
 * Quotas d'envoi externes persistants, partagés entre processus et instances.
 * Les fenêtres sont calculées par PostgreSQL ; aucune limite ne dépend de la mémoire du serveur.
 */
export function createNotificationQuota({ db }) {
  async function reserve(userId, channel, kind) {
    const key = String(channel).toUpperCase();
    let quotaKey;
    let window;
    let limit;
    if (key === "EMAIL") {
      quotaKey = String(kind || "OTHER").slice(0, 60);
      window = "hour";
      limit = 1;
    } else if (key === "SMS") {
      quotaKey = "*";
      window = "day";
      limit = 5;
    } else {
      return { reserved: true, unlimited: true };
    }
    const expression = window === "hour"
      ? "date_trunc('hour', now() at time zone 'UTC') at time zone 'UTC'"
      : "date_trunc('day', now() at time zone 'UTC') at time zone 'UTC'";
    const rows = await db.query(
      `insert into ika_notification_rate_limits(user_id, channel, quota_key, window_start, used)
       values ($1, $2, $3, ${expression}, 1)
       on conflict (user_id, channel, quota_key, window_start)
       do update set used = ika_notification_rate_limits.used + 1, updated_at = now()
       where ika_notification_rate_limits.used < $4
       returning window_start`,
      [userId, key, quotaKey, limit],
    );
    return rows[0] ? { reserved: true, userId, channel: key, quotaKey, windowStart: rows[0].window_start } : { reserved: false };
  }

  async function release(reservation) {
    if (!reservation?.reserved || reservation.unlimited) return false;
    const rows = await db.query(
      `update ika_notification_rate_limits set used = greatest(0, used - 1), updated_at = now()
       where user_id = $1 and channel = $2 and quota_key = $3 and window_start = $4
       returning used`,
      [reservation.userId, reservation.channel, reservation.quotaKey, reservation.windowStart],
    );
    return rows.length > 0;
  }

  return { reserve, release };
}
