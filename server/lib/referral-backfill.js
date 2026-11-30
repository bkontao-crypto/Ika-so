/**
 * Reprise de l'historique des commissions d'apporteurs au journal financier — TASK-012 étape 4. COMMANDE MANUELLE UNIQUEMENT (jamais de minuterie, jamais au démarrage).
 * Une commission VALIDATED sans aucune écriture au journal (validée avant la migration 108, ou pendant que l'interrupteur « referral_journal » était coupé)
 * reçoit UNE écriture positive, par le même service que la validation (referralJournal.sync) : aucune logique d'écriture n'est dupliquée ici.
 * Garanties héritées de sync : écriture dans la transaction de la commission (verrou de ligne), rang unique en base (migration 108) → rejouable,
 * deux exécutions simultanées ne produisent jamais deux écritures. Une commission par transaction : l'échec de l'une n'empêche pas les autres.
 * Par défaut : simulation. Écriture seulement avec --apply ET --confirm=REPRENDRE, et seulement si l'interrupteur est ouvert.
 * L'écriture est datée du jour de la reprise (le journal est en ajout seul) ; sa justification porte la mention de la reprise.
 */
import { newId } from "./security.js";

export const BACKFILL_CONFIRM_WORD = "REPRENDRE";
export const BACKFILL_DEFAULT_LIMIT = 200;
export const BACKFILL_MAX_LIMIT = 1000;
export const BACKFILL_NOTE = "Reprise de l'historique (TASK-012 étape 4)";
export const BACKFILL_AUDIT_ACTION = "REFERRAL_JOURNAL_BACKFILL";

export function parseBackfillArgs(argv) {
  const opts = { apply: false, confirm: "", limit: BACKFILL_DEFAULT_LIMIT };
  for (const arg of argv) {
    if (arg === "--apply") opts.apply = true;
    else if (arg.startsWith("--confirm=")) opts.confirm = arg.slice("--confirm=".length);
    else if (arg.startsWith("--limit=")) opts.limit = Number(arg.slice("--limit=".length));
    else throw new Error(`Option inconnue : ${arg}`);
  }
  if (!Number.isInteger(opts.limit) || opts.limit < 1 || opts.limit > BACKFILL_MAX_LIMIT) {
    throw new Error(`--limit doit être un entier entre 1 et ${BACKFILL_MAX_LIMIT}.`);
  }
  if (opts.apply && opts.confirm !== BACKFILL_CONFIRM_WORD) {
    throw new Error(`Écriture refusée : ajoutez --confirm=${BACKFILL_CONFIRM_WORD} (après avoir relu la simulation et vérifié une sauvegarde ou une branche Neon).`);
  }
  if (!opts.apply && opts.confirm) throw new Error("--confirm n'a de sens qu'avec --apply.");
  return opts;
}

/** Commission validée qui n'a AUCUNE écriture au journal : la même condition sert à la simulation et à la reprise. */
const MISSING = `c.status = 'VALIDATED' and not exists (select 1 from ika_financial_entries e where e.referral_commission_id = c.id)`;

/** Simulation : liste (les plus anciennes d'abord par identifiant) et totaux par devise, jamais additionnés entre devises. Ne modifie rien. */
export async function findMissing(db, { limit = BACKFILL_DEFAULT_LIMIT } = {}) {
  const candidates = await db.query(
    `select c.id, c.partner_id, c.amount::text as amount, c.currency::text as currency, c.source_type, c.source_id
       from ika_referral_commissions c where ${MISSING} order by c.id limit $1`, [limit]);
  const totals = await db.query(
    `select c.currency::text as currency, count(*)::int as n, coalesce(sum(c.amount), 0)::bigint::text as total
       from ika_referral_commissions c where ${MISSING} group by 1 order by 1`);
  return { candidates, totalCount: totals.reduce((s, t) => s + t.n, 0), totalsByCurrency: totals.map((t) => ({ currency: t.currency, count: t.n, total: t.total })) };
}

/**
 * Reprise d'un seul lot (au plus `limit` commissions). Refuse d'écrire si l'interrupteur est coupé : sync n'écrirait rien et le rapport serait trompeur.
 * Rapport : written (écriture faite), skipped (déjà à jour entre la simulation et l'écriture), failed (erreur sur cette commission seulement).
 * Une ligne est inscrite dans ika_audit à chaque exécution réelle, même vide.
 */
export async function runBackfill(db, journal, { limit = BACKFILL_DEFAULT_LIMIT, actor = "cli" } = {}) {
  if (!(await journal.enabled())) {
    throw new Error("Interrupteur « referral_journal » coupé : ouvrez-le d'abord (Owner Center > Portefeuilles), sinon aucune écriture ne serait faite.");
  }
  const { candidates, totalCount } = await findMissing(db, { limit });
  const written = []; const skipped = []; const failed = [];
  for (const c of candidates) {
    try {
      const entry = await db.transaction((tx) => journal.sync(tx, c.id, { note: BACKFILL_NOTE }));
      if (entry) written.push({ commissionId: c.id, entryId: entry.id, amount: entry.amount, currency: c.currency });
      else skipped.push({ commissionId: c.id });
    } catch (error) {
      failed.push({ commissionId: c.id, error: String(error?.message ?? error) });
    }
  }
  await db.query(
    "insert into ika_audit (id, actor_id, action, listing_id, note) values ($1, $2, $3, null, $4)",
    [newId("aud"), actor, BACKFILL_AUDIT_ACTION, `${written.length} écrite(s), ${skipped.length} déjà à jour, ${failed.length} en échec, lot de ${limit}`],
  );
  return { written, skipped, failed, remaining: Math.max(0, totalCount - written.length - skipped.length) };
}
