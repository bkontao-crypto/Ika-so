import { randomUUID } from "node:crypto";

const CHANNELS = ["EMAIL", "SMS", "WHATSAPP"];
const MAX_ATTEMPTS = 8;
const BATCH_SIZE = 10;
const LOCK_MS = 300_000;

const safePayload = (note) => ({
  title: String(note?.title ?? "").slice(0, 160),
  link: String(note?.link ?? "").slice(0, 200),
});

/**
 * File externe durable, une ligne indépendante par canal.
 * Le contenu du message privé (body) n'est jamais copié dans l'outbox.
 * Livraison au moins une fois : une coupure après acceptation fournisseur et avant marquage SENT peut produire un doublon.
 */
export function createNotificationOutbox({ db, deliver, logger = null, now = () => Date.now(), workerId = randomUUID }) {
  async function enqueueTx(tx, userId, note, notificationId) {
    if (!userId || !notificationId || !note?.kind) return false;
    const payload = safePayload(note);
    for (const channel of CHANNELS) {
      await tx.query(
        `insert into ika_notification_outbox
           (id, notification_id, user_id, channel, kind, payload)
         values ($1, $2, $3, $4, $5, $6::jsonb)
         on conflict (notification_id, channel) do nothing`,
        [randomUUID(), String(notificationId), userId, channel, String(note.kind).slice(0, 60), JSON.stringify(payload)],
      );
    }
    return true;
  }

  async function enqueue(userId, note, notificationId) {
    return db.transaction((tx) => enqueueTx(tx, userId, note, notificationId));
  }

  async function claim(limit = BATCH_SIZE) {
    const owner = workerId();
    const rows = await db.transaction(async (tx) => tx.query(
      `with due as (
         select id from ika_notification_outbox
         where (status = 'PENDING' and available_at <= now())
            or (status = 'PROCESSING' and locked_until < now())
         order by available_at asc, created_at asc
         for update skip locked
         limit $1
       )
       update ika_notification_outbox o
       set status = 'PROCESSING', attempts = o.attempts + 1,
           locked_at = now(), locked_until = now() + ($2 * interval '1 millisecond'),
           locked_by = $3
       from due where o.id = due.id
       returning o.id, o.user_id, o.channel, o.kind, o.payload, o.attempts`,
      [Math.max(1, Math.min(100, Number(limit) || BATCH_SIZE)), LOCK_MS, owner],
    ));
    return { owner, rows };
  }

  async function finish(row, owner, status, errorCode = null, delayMs = 0) {
    const sent = status === "SENT";
    await db.query(
      `update ika_notification_outbox
       set status = $3, sent_at = case when $3 = 'SENT' then now() else sent_at end,
           available_at = case when $3 = 'PENDING' then now() + ($4 * interval '1 millisecond') else available_at end,
           last_error_code = $5, locked_at = null, locked_until = null, locked_by = null
       where id = $1 and status = 'PROCESSING' and locked_by = $2`,
      [row.id, owner, status, delayMs, errorCode],
    );
    return sent;
  }

  async function flush({ limit = BATCH_SIZE } = {}) {
    const { owner, rows } = await claim(limit);
    const result = { claimed: rows.length, sent: 0, skipped: 0, retried: 0, dead: 0 };
    for (const row of rows) {
      const note = { kind: row.kind, title: row.payload?.title ?? "", link: row.payload?.link ?? "" };
      try {
        const delivery = await deliver(row.user_id, note, { channel: row.channel });
        const key = row.channel.toLowerCase();
        if (delivery?.[key] === true) {
          await finish(row, owner, "SENT");
          result.sent += 1;
        } else if (delivery?.error) {
          if (row.attempts >= MAX_ATTEMPTS) {
            await finish(row, owner, "DEAD", "MAX_ATTEMPTS");
            result.dead += 1;
          } else {
            const delay = Math.min(60, 2 ** Math.min(row.attempts - 1, 6)) * 60_000;
            await finish(row, owner, "PENDING", "DELIVERY_FAILED", delay);
            result.retried += 1;
          }
        } else {
          // Pas de canal configuré, préférence désactivée, absence de consentement ou quota atteint.
          await finish(row, owner, "SKIPPED", "NOT_ELIGIBLE");
          result.skipped += 1;
        }
      } catch (error) {
        const terminal = row.attempts >= MAX_ATTEMPTS;
        await finish(row, owner, terminal ? "DEAD" : "PENDING", "WORKER_ERROR",
          terminal ? 0 : Math.min(60, 2 ** Math.min(row.attempts - 1, 6)) * 60_000);
        if (terminal) result.dead += 1;
        else result.retried += 1;
        try { logger?.warn("notification_outbox_delivery_error", { channel: row.channel, attempt: row.attempts }); } catch {}
      }
    }
    return result;
  }

  return { enqueue, enqueueTx, flush };
}
