// Commissions des apporteurs écrites au journal financier, lot 4 étape 2 (TASK-012, cahier d'ordonnance §20 ; migration 108).
// Décisions du propriétaire (30/11/2026) : écriture à la VALIDATION par l'équipe (pas avant) ; bénéficiaire = identifiant du partenaire ;
// blocage ou annulation après versement au solde = écriture négative liée, aucune écriture existante modifiée ; interrupteur coupé par défaut.
// Principe : le solde d'une commission dans le journal doit valoir son montant si elle est VALIDATED, 0 sinon. sync() écrit seulement l'écart,
// dans la transaction de la décision : une erreur annule la décision et l'écriture ensemble. Rejouable sans double écriture (rang unique, migration 108).
// Interrupteur « referral_journal » coupé : aucun NOUVEAU versement au solde. Une reprise reste écrite si la commission a déjà un solde
// (versé quand l'interrupteur était ouvert) : sinon couper l'interrupteur laisserait au solde une commission bloquée ou annulée.
// Commissions validées avant ce lot (ou pendant que l'interrupteur était coupé) : rien n'est écrit ici ; leur reprise est l'étape 4.
import { badRequest, conflict } from "../lib/errors.js";

export const SETTINGS_KEY = "referral_journal";
export const ORIGIN = "REFERRAL";

export function createReferralJournal({ db, accounts = null }) {
  async function enabled(q) {
    const [row] = await q.query("select value from ika_superadmin_settings where key = $1", [SETTINGS_KEY]);
    return row?.value?.enabled === true;
  }

  /** Paiement d'essai (fournisseur « fake ») à l'origine d'une commission de commande : l'écriture le signale, jamais présentée comme réelle. */
  async function providerOf(q, c) {
    if (c.source_type !== "ORDER") return null;
    const [p] = await q.query(
      "select provider from ika_payments where order_id = $1 and status in ('PAID', 'REFUNDED') order by paid_at nulls last, created_at limit 1", [c.source_id]);
    return p?.provider ?? null;
  }

  return {
    enabled: () => enabled(db),

    /**
     * Met le journal en accord avec le statut d'une commission. À appeler DANS la transaction qui change ce statut, après le changement.
     * Renvoie l'écriture produite ({ id, amount, seq }) ou null si rien n'était à écrire.
     */
    async sync(tx, commissionId, { actorId = null, note = "" } = {}) {
      const [c] = await tx.query("select * from ika_referral_commissions where id = $1 for update", [commissionId]);
      if (!c) return null;
      const amount = Number(c.amount);
      const entries = await tx.query(
        "select id, amount::text as amount, referral_seq from ika_financial_entries where referral_commission_id = $1 order by referral_seq", [c.id]);
      const balance = entries.reduce((s, e) => s + Number(e.amount), 0);
      const lastSeq = entries.length ? Number(entries[entries.length - 1].referral_seq) : 0;
      const target = c.status === "VALIDATED" ? amount : 0;
      if (balance === target) return null;
      let value; let reversesId = null;
      if (balance === 0 && target > 0) {
        if (!(await enabled(tx))) return null; // interrupteur coupé : aucun nouveau versement au solde
        value = target;
      } else if (target === 0 && balance > 0) {
        const lastPositive = [...entries].reverse().find((e) => Number(e.amount) > 0);
        value = -balance; reversesId = lastPositive.id;
      } else {
        // Montant de la commission différent de celui déjà versé : jamais corrigé en silence, la décision est annulée.
        throw conflict("Écart entre la commission et le journal financier : décision annulée, à examiner.");
      }
      const seq = lastSeq + 1;
      const [row] = await tx.query(
        `insert into ika_financial_entries (entry_type, amount, currency, origin, order_id, beneficiary, provider, author, justification, reverses_id,
                                            referral_commission_id, referral_seq, occurred_at)
         values ('PARTNER_COMMISSION', $1, $2, '${ORIGIN}', $3, $4, $5, $6, $7, $8, $9, $10, now()) returning id`,
        [value, c.currency, c.source_type === "ORDER" ? c.source_id : null, c.partner_id, await providerOf(tx, c), actorId ?? "system",
          `Commission d'apporteur ${c.id} (${value > 0 ? "validée" : c.status === "BLOCKED" ? "bloquée" : c.status === "CANCELLED" ? "annulée" : "remise à l'étude"})${note ? ` : ${String(note).slice(0, 300)}` : ""}`,
          reversesId, c.id, seq],
      );
      return { id: row.id, amount: value, seq };
    },

    /** État de l'interrupteur, pour l'équipe (permission « economie.commissions »). */
    async status(actorId) {
      await accounts.requirePermission(actorId, "economie.commissions");
      return { enabled: await enabled(db) };
    },

    /** Ouvre ou coupe l'interrupteur « referral_journal ». Confirmation explicite exigée ; inscrit au journal d'audit. */
    async setEnabled(actorId, value, { confirm = false } = {}) {
      await accounts.requirePermission(actorId, "economie.commissions");
      if (typeof value !== "boolean") throw badRequest("Valeur attendue : vrai ou faux.");
      if (!confirm) throw badRequest("Confirmation requise.");
      await db.query(
        `insert into ika_superadmin_settings (key, value, updated_by) values ($1, $2, $3)
         on conflict (key) do update set value = excluded.value, updated_at = now(), updated_by = excluded.updated_by`,
        [SETTINGS_KEY, JSON.stringify({ enabled: value }), actorId],
      );
      await accounts.audit(actorId, value ? "REFERRAL_JOURNAL_ENABLED" : "REFERRAL_JOURNAL_DISABLED", null,
        `Écriture des commissions d'apporteurs au journal ${value ? "ouverte" : "coupée"}`);
      return { enabled: value };
    },
  };
}
