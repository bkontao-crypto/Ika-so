import { randomUUID } from "node:crypto";
import { badRequest, conflict, forbidden, notFound } from "../lib/errors.js";

const CHANNELS = new Set(["EMAIL", "SMS", "WHATSAPP"]);
const MAX_TOPUP_XOF = 1000000;
const money = (v) => Number(v ?? 0);

export function createNotificationBilling({ db }) {
  let accounts = null;
  async function wallet(userId) {
    await db.query("insert into ika_notification_wallets(user_id) values ($1) on conflict do nothing", [userId]);
    const [w] = await db.query("select balance_xof, reserved_xof from ika_notification_wallets where user_id = $1", [userId]);
    const prices = await db.query("select channel, price_xof, enabled from ika_notification_prices order by channel");
    const history = await db.query("select entry_type, amount_xof, channel, description, created_at from ika_notification_wallet_ledger where user_id = $1 order by created_at desc limit 20", [userId]);
    return {
      balanceXof: money(w?.balance_xof),
      reservedXof: money(w?.reserved_xof),
      availableXof: money(w?.balance_xof) - money(w?.reserved_xof),
      prices: prices.map((p) => ({ channel: p.channel.toLowerCase(), priceXof: money(p.price_xof), enabled: p.enabled === true })),
      history: history.map((entry) => ({ type: entry.entry_type, amountXof: money(entry.amount_xof), channel: entry.channel?.toLowerCase() ?? null, description: entry.description, createdAt: entry.created_at })),
    };
  }

  async function canCharge(userId, channel) {
    const key = String(channel).toUpperCase();
    if (!CHANNELS.has(key)) return false;
    const [p] = await db.query("select price_xof, enabled from ika_notification_prices where channel = $1", [key]);
    if (!p?.enabled || money(p.price_xof) <= 0) return false;
    const w = await wallet(userId);
    return w.availableXof >= money(p.price_xof);
  }

  async function canChargeMany(userId, channels) {
    const keys = [...new Set(channels.map((channel) => String(channel).toUpperCase()))];
    if (keys.some((key) => !CHANNELS.has(key))) return false;
    if (!keys.length) return true;
    const prices = await db.query("select channel, price_xof, enabled from ika_notification_prices where channel = any($1::text[])", [keys]);
    if (prices.length !== keys.length || prices.some((p) => !p.enabled || money(p.price_xof) <= 0)) return false;
    await db.query("insert into ika_notification_wallets(user_id) values ($1) on conflict do nothing", [userId]);
    const [w] = await db.query("select balance_xof, reserved_xof from ika_notification_wallets where user_id = $1", [userId]);
    const required = prices.reduce((sum, p) => sum + money(p.price_xof), 0);
    return money(w?.balance_xof) - money(w?.reserved_xof) >= required;
  }

  async function reserve(userId, channel) {
    const key = String(channel).toUpperCase();
    if (!CHANNELS.has(key)) return { reserved: false, reason: "CANAL_INCONNU" };
    return db.transaction(async (tx) => {
      await tx.query("insert into ika_notification_wallets(user_id) values ($1) on conflict do nothing", [userId]);
      const [p] = await tx.query("select price_xof, enabled from ika_notification_prices where channel = $1 for share", [key]);
      if (!p?.enabled || money(p.price_xof) <= 0) return { reserved: false, reason: "TARIF_NON_CONFIGURE" };
      const [w] = await tx.query("select balance_xof, reserved_xof from ika_notification_wallets where user_id = $1 for update", [userId]);
      const price = money(p.price_xof);
      if (money(w?.balance_xof) - money(w?.reserved_xof) < price) return { reserved: false, reason: "SOLDE_INSUFFISANT" };
      const id = randomUUID();
      await tx.query("update ika_notification_wallets set reserved_xof = reserved_xof + $2, updated_at = now() where user_id = $1", [userId, price]);
      await tx.query("insert into ika_notification_reservations(id,user_id,channel,price_xof) values ($1,$2,$3,$4)", [id, userId, key, price]);
      return { reserved: true, id, priceXof: price };
    });
  }

  async function settle(reservationId, sent) {
    return db.transaction(async (tx) => {
      const [r] = await tx.query("select * from ika_notification_reservations where id = $1 for update", [reservationId]);
      if (!r || r.status !== "RESERVED") return false;
      await tx.query(
        "update ika_notification_wallets set reserved_xof = greatest(0, reserved_xof - $2), balance_xof = case when $3 then balance_xof - $2 else balance_xof end, updated_at = now() where user_id = $1",
        [r.user_id, r.price_xof, sent === true],
      );
      if (sent === true) {
        await tx.query(
          "insert into ika_notification_wallet_ledger(id,user_id,entry_type,amount_xof,channel,reference,description) values ($1,$2,'DEBIT',$3,$4,$5,$6) on conflict(reference) do nothing",
          [randomUUID(), r.user_id, -money(r.price_xof), r.channel, "send:" + r.id, "Notification " + r.channel.toLowerCase() + " envoyée"],
        );
      }
      await tx.query("update ika_notification_reservations set status = $2, settled_at = now() where id = $1", [r.id, sent === true ? "SENT" : "RELEASED"]);
      return true;
    });
  }

  async function credit(tx, userId, amountXof, reference, description = "Recharge du portefeuille notifications") {
    const amount = Number(amountXof);
    if (!Number.isSafeInteger(amount) || amount <= 0 || amount > MAX_TOPUP_XOF) throw badRequest("Montant de recharge invalide.");
    const inserted = await tx.query(
      "insert into ika_notification_wallet_ledger(id,user_id,entry_type,amount_xof,reference,description) values ($1,$2,'TOPUP',$3,$4,$5) on conflict(reference) do nothing returning id",
      [randomUUID(), userId, amount, "topup:" + reference, description.slice(0, 200)],
    );
    if (!inserted[0]) return false;
    await tx.query(
      "insert into ika_notification_wallets(user_id,balance_xof) values ($1,$2) on conflict(user_id) do update set balance_xof = ika_notification_wallets.balance_xof + excluded.balance_xof, updated_at = now()",
      [userId, amount],
    );
    return true;
  }

  async function refundTopup(tx, payment) {
    const amount = money(payment.notification_credit_xof ?? payment.amount_xof);
    const [w] = await tx.query("select balance_xof, reserved_xof from ika_notification_wallets where user_id = $1 for update", [payment.user_id]);
    if (!w || money(w.balance_xof) - money(w.reserved_xof) < amount) {
      throw conflict("Recharge déjà consommée : le remboursement automatique est bloqué et doit être vérifié manuellement.");
    }
    const inserted = await tx.query(
      "insert into ika_notification_wallet_ledger(id,user_id,entry_type,amount_xof,reference,description) values ($1,$2,'REFUND',$3,$4,$5) on conflict(reference) do nothing returning id",
      [randomUUID(), payment.user_id, -amount, "refund:" + payment.id, "Remboursement recharge " + payment.id],
    );
    if (inserted[0]) await tx.query("update ika_notification_wallets set balance_xof = balance_xof - $2, updated_at = now() where user_id = $1", [payment.user_id, amount]);
  }

  return {
    setGuards({ accounts: a }) { accounts = a; },
    wallet,
    canCharge,
    canChargeMany,
    reserve,
    settle,
    credit,
    refundTopup,
    async adminOverview(actorId) {
      if (!accounts) throw forbidden("Accès réservé au Superadmin.");
      await accounts.requireStaff(actorId, "SUPERADMIN");
      const prices = await db.query("select channel, price_xof, enabled, updated_at from ika_notification_prices order by channel");
      const [totals] = await db.query("select count(*)::int as sends, coalesce(sum(-amount_xof),0)::bigint as spent_xof from ika_notification_wallet_ledger where entry_type = 'DEBIT'");
      const [pending] = await db.query("select count(*)::int as count, coalesce(sum(price_xof),0)::bigint as reserved_xof from ika_notification_reservations where status = 'RESERVED'");
      const pendingItems = await db.query("select id, user_id, channel, price_xof, created_at from ika_notification_reservations where status = 'RESERVED' order by created_at asc limit 100");
      return {
        prices: prices.map((p) => ({ channel: p.channel, priceXof: money(p.price_xof), enabled: p.enabled, updatedAt: p.updated_at })),
        usage: { sends: totals.sends, spentXof: money(totals.spent_xof) },
        pendingReservations: { count: pending.count, reservedXof: money(pending.reserved_xof), items: pendingItems.map((r) => ({ id: r.id, userId: r.user_id, channel: r.channel, priceXof: money(r.price_xof), createdAt: r.created_at })) },
      };
    },
    async reconcileReservation(actorId, reservationId, { sent, reason }) {
      if (!accounts) throw forbidden("Accès réservé au Superadmin.");
      await accounts.requireStaff(actorId, "SUPERADMIN");
      if (typeof sent !== "boolean") throw badRequest("Le résultat réel de l'envoi doit être confirmé.");
      const note = String(reason ?? "").trim().slice(0, 300);
      if (note.length < 8) throw badRequest("Un motif de rapprochement (8 caractères minimum) est obligatoire.");
      await db.transaction(async (tx) => {
        const [r] = await tx.query("select * from ika_notification_reservations where id = $1 for update", [reservationId]);
        if (!r) throw notFound("Réservation introuvable.");
        if (r.status !== "RESERVED") throw conflict("Cette réservation a déjà été rapprochée.");
        const [w] = await tx.query("select balance_xof, reserved_xof from ika_notification_wallets where user_id = $1 for update", [r.user_id]);
        const amount = money(r.price_xof);
        if (!w || money(w.reserved_xof) < amount || (sent && money(w.balance_xof) < amount)) throw conflict("Le portefeuille ne correspond plus à cette réservation. Vérification manuelle nécessaire.");
        if (sent) {
          const inserted = await tx.query(
            "insert into ika_notification_wallet_ledger(id,user_id,entry_type,amount_xof,channel,reference,description) values ($1,$2,'DEBIT',$3,$4,$5,$6) on conflict(reference) do nothing returning id",
            [randomUUID(), r.user_id, -amount, r.channel, "send:" + r.id, "Notification " + r.channel.toLowerCase() + " confirmée lors du rapprochement"],
          );
          if (!inserted[0]) throw conflict("Le débit de cette réservation existe déjà.");
        }
        await tx.query("update ika_notification_wallets set reserved_xof = reserved_xof - $2, balance_xof = case when $3 then balance_xof - $2 else balance_xof end, updated_at = now() where user_id = $1", [r.user_id, amount, sent]);
        await tx.query("update ika_notification_reservations set status = $2, settled_at = now() where id = $1", [r.id, sent ? "SENT" : "RELEASED"]);
        await tx.query(
          "insert into ika_moderation_audit (actor_id, action, target_type, target_id, details) values ($1, 'NOTIFICATION_RESERVATION_RECONCILED', 'notification_reservation', $2, $3)",
          [actorId, r.id, JSON.stringify({ userId: r.user_id, channel: r.channel, amountXof: amount, outcome: sent ? "SENT" : "NOT_SENT", reason: note })],
        );
      });
      return { ok: true, reservationId, status: sent ? "SENT" : "RELEASED" };
    },
    async setPrice(actorId, channel, { priceXof, enabled }) {
      if (!accounts) throw forbidden("Accès réservé au Superadmin.");
      await accounts.requireStaff(actorId, "SUPERADMIN");
      const key = String(channel).toUpperCase();
      const price = Number(priceXof);
      if (!CHANNELS.has(key)) throw notFound("Canal de notification inconnu.");
      if (!Number.isSafeInteger(price) || price < 0 || price > 100000) throw badRequest("Tarif invalide (0 à 100 000 FCFA).");
      if (typeof enabled !== "boolean" || (enabled && price <= 0)) throw badRequest("Un tarif activé doit être supérieur à zéro.");
      await db.transaction(async (tx) => {
        const rows = await tx.query(
          "update ika_notification_prices set price_xof = $2, enabled = $3, updated_by = $4, updated_at = now() where channel = $1 returning channel",
          [key, price, enabled, actorId],
        );
        if (!rows[0]) throw notFound("Tarif introuvable.");
        await tx.query(
          "insert into ika_moderation_audit (actor_id, action, target_type, target_id, details) values ($1, 'NOTIFICATION_PRICE_SET', 'notification_price', $2, $3)",
          [actorId, key, JSON.stringify({ priceXof: price, enabled })],
        );
      });
      return { channel: key, priceXof: price, enabled };
    },
    async creditManually(actorId, userId, amountXof, reason) {
      if (!accounts) throw forbidden("Accès réservé au Superadmin.");
      await accounts.requireStaff(actorId, "SUPERADMIN");
      const amount = Number(amountXof);
      const note = String(reason ?? "").trim().slice(0, 200);
      if (!userId) throw badRequest("Compte destinataire obligatoire.");
      if (!note) throw badRequest("Le motif du crédit manuel est obligatoire.");
      if (!Number.isSafeInteger(amount) || amount <= 0 || amount > MAX_TOPUP_XOF) throw badRequest("Montant invalide (1 à 1 000 000 FCFA).");
      await db.transaction(async (tx) => {
        await tx.query("select pg_advisory_xact_lock(hashtext($1))", ["notification-wallet:" + userId]);
        await tx.query("insert into ika_notification_wallet_ledger(id,user_id,entry_type,amount_xof,reference,description) values ($1,$2,'MANUAL_CREDIT',$3,$4,$5)",
          [randomUUID(), userId, amount, "manual:" + randomUUID(), note]);
        await tx.query("insert into ika_notification_wallets(user_id,balance_xof) values ($1,$2) on conflict(user_id) do update set balance_xof = ika_notification_wallets.balance_xof + excluded.balance_xof, updated_at = now()", [userId, amount]);
        await tx.query(
          "insert into ika_moderation_audit (actor_id, action, target_type, target_id, details) values ($1, 'NOTIFICATION_WALLET_CREDIT', 'user', $2, $3)",
          [actorId, userId, JSON.stringify({ amountXof: amount, reason: note })],
        );
      });
      return wallet(userId);
    },
  };
}
