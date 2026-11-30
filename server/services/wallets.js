// Portefeuilles de suivi des commissions, lot 4 étape 1 (cahier d'ordonnance §20, TASK-012) : LECTURE SEULE, sans migration.
// Un portefeuille n'est NI un compte bancaire NI de la monnaie électronique : libellé « Solde disponible à réclamer ». Aucun retrait ici (lot 5).
// Deux sources, jamais mélangées, jamais additionnées entre devises (§24) ni entre écritures d'essai (fournisseur « fake ») et réelles :
//  - le JOURNAL (ika_financial_entries, migration 106) : solde disponible = écritures PARTNER_COMMISSION + PAYOUT du bénéficiaire (identifiant du partenaire) ;
//  - les commissions des apporteurs (ika_referral_commissions, migrations 104 et 105) : en attente, validées, bloquées, annulées.
// Personne, administrateur compris, ne peut modifier un solde : ce service n'écrit nulle part. L'apporteur ne voit que son portefeuille ;
// l'équipe voit tous les portefeuilles avec la permission « economie.commissions », revérifiée à chaque appel.
import { conflict, notFound } from "../lib/errors.js";

export const LABEL = "Solde disponible à réclamer";
export const NOTE = "Suivi de vos commissions : ce solde n'est ni un compte bancaire ni de la monnaie électronique, et aucun retrait n'est possible pour le moment.";
const HISTORY_MAX = 50;
const LIST_MAX = 200;
const MAX_SAFE = BigInt(Number.MAX_SAFE_INTEGER);
const STATUSES = Object.freeze({ PENDING: "pending", VALIDATED: "validated", BLOCKED: "blocked", CANCELLED: "cancelled" });
const iso = (d) => (d instanceof Date ? d.toISOString() : d ?? null);

/** Entier sûr en JavaScript, sinon refus net : un montant arrondi en silence serait pire qu'une erreur. */
function safe(value) {
  let big;
  try { big = BigInt(value); } catch { throw conflict("Montant illisible dans le portefeuille."); }
  if (big > MAX_SAFE || big < -MAX_SAFE) throw conflict("Montant trop grand pour être affiché sans risque d'erreur.");
  return Number(big);
}

const partnerView = (p) => ({ id: p.id, name: p.full_name, status: p.status });
/** Vue volontairement réduite : ni payeur, ni auteur, ni paiement, ni commande (le détail reste dans le journal du personnel). */
const historyView = (r) => ({
  id: r.id, reference: r.reference, type: r.entry_type, amount: safe(r.amount), currency: r.currency, origin: r.origin,
  test: r.provider === "fake", reversesId: r.reverses_id, occurredAt: iso(r.occurred_at),
});

export function createWallets({ db, accounts }) {
  /** Soldes de plusieurs bénéficiaires en deux requêtes groupées ; l'identifiant du bénéficiaire du journal est celui du partenaire. */
  async function balances(ids) {
    if (!ids.length) return { journal: [], referral: [] };
    const [journal, referral] = await Promise.all([
      db.query(
        `select e.beneficiary, e.currency::text as currency, (coalesce(e.provider, '') = 'fake') as test,
                coalesce(sum(e.amount) filter (where e.entry_type = 'PARTNER_COMMISSION'), 0)::text as commissions,
                coalesce(sum(e.amount) filter (where e.entry_type = 'PAYOUT'), 0)::text as payouts,
                count(*)::int as n
           from ika_financial_entries e
          where e.beneficiary = any($1::text[]) and e.entry_type in ('PARTNER_COMMISSION', 'PAYOUT')
          group by 1, 2, 3 order by 1, 2, 3`, [ids]),
      // Montants en plus petite unité de la devise (entiers) : arrondi explicite pour que la somme reste un entier lisible.
      db.query(
        `select c.partner_id, c.currency::text as currency, c.status, count(*)::int as n, coalesce(sum(c.amount), 0)::bigint::text as total
           from ika_referral_commissions c where c.partner_id = any($1::text[]) group by 1, 2, 3 order by 1, 2, 3`, [ids]),
    ]);
    return { journal, referral };
  }

  function walletOf(partner, { journal, referral }) {
    const fromJournal = journal.filter((r) => r.beneficiary === partner.id).map((r) => {
      const commissions = BigInt(r.commissions); const payouts = BigInt(r.payouts);
      // Les versements (PAYOUT, lot 5) sont négatifs : le disponible est la somme des deux, le « déjà payé » leur opposé.
      return { currency: r.currency, test: r.test, count: r.n, commissions: safe(commissions), payouts: safe(payouts), available: safe(commissions + payouts), paid: safe(-payouts) };
    });
    const byCurrency = new Map();
    for (const r of referral.filter((x) => x.partner_id === partner.id)) {
      const line = byCurrency.get(r.currency) ?? { currency: r.currency, pending: 0, validated: 0, blocked: 0, cancelled: 0 };
      const key = STATUSES[r.status];
      if (key) line[key] = safe(r.total);
      byCurrency.set(r.currency, line);
    }
    return { partner: partnerView(partner), label: LABEL, note: NOTE, journal: fromJournal, referral: [...byCurrency.values()] };
  }

  async function detail(partner) {
    const b = await balances([partner.id]);
    const rows = await db.query(
      `select e.id, e.reference, e.entry_type, e.amount::text as amount, e.currency::text as currency, e.origin, e.provider, e.reverses_id, e.occurred_at
         from ika_financial_entries e where e.beneficiary = $1 and e.entry_type in ('PARTNER_COMMISSION', 'PAYOUT')
        order by e.occurred_at desc, e.id desc limit $2`, [partner.id, HISTORY_MAX + 1]);
    return { ...walletOf(partner, b), history: rows.slice(0, HISTORY_MAX).map(historyView), historyTruncated: rows.length > HISTORY_MAX };
  }

  return {
    /** Portefeuille de l'apporteur connecté : le sien, jamais celui d'un autre. */
    async mine(userId) {
      await accounts.requireActive(userId);
      const [p] = await db.query("select id, full_name, status from ika_referral_partners where user_id = $1", [userId]);
      if (!p) throw notFound("Aucun portefeuille : vous n'avez pas d'inscription d'apporteur.");
      return detail(p);
    },

    /** Portefeuille d'un apporteur, pour l'équipe (permission « economie.commissions »). */
    async forStaff(actorId, partnerId) {
      await accounts.requirePermission(actorId, "economie.commissions");
      const [p] = await db.query("select id, full_name, status from ika_referral_partners where id = $1", [String(partnerId ?? "").trim().slice(0, 80)]);
      if (!p) throw notFound("Portefeuille introuvable.");
      return detail(p);
    },

    /** Tous les portefeuilles (les plus récents d'abord, 200 au plus), sans historique : soldes seulement. */
    async listForStaff(actorId) {
      await accounts.requirePermission(actorId, "economie.commissions");
      const partners = await db.query("select id, full_name, status from ika_referral_partners order by created_at desc, id desc limit $1", [LIST_MAX]);
      const b = await balances(partners.map((p) => p.id));
      return { wallets: partners.map((p) => walletOf(p, b)), limit: LIST_MAX };
    },
  };
}
