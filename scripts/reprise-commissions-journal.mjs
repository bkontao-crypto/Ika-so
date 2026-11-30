// Reprise de l'historique des commissions d'apporteurs au journal (TASK-012 étape 4). MANUEL ; simulation par défaut ; jamais appelé automatiquement.
// À lancer D'ABORD sur une copie ou une branche Neon, JAMAIS en production sans sauvegarde et sans l'accord du propriétaire.
//   Simulation :   DATABASE_URL=… node scripts/reprise-commissions-journal.mjs
//   Écriture :     DATABASE_URL=… node scripts/reprise-commissions-journal.mjs --apply --confirm=REPRENDRE
// Option : --limit=200 (1000 maximum, un seul lot par exécution ; relancer pour le lot suivant). Rejouable : une commission déjà reprise est ignorée.
import { createDb } from "../server/db.js";
import { createReferralJournal } from "../server/services/referral-journal.js";
import { findMissing, parseBackfillArgs, runBackfill } from "../server/lib/referral-backfill.js";

let opts;
try {
  opts = parseBackfillArgs(process.argv.slice(2));
} catch (error) {
  console.error(`[reprise] ${error.message}`);
  process.exit(2);
}
const url = process.env.DATABASE_URL;
if (!url) {
  console.error("[reprise] DATABASE_URL est obligatoire.");
  process.exit(2);
}

const db = createDb(url);
try {
  const journal = createReferralJournal({ db });
  const found = await findMissing(db, { limit: opts.limit });
  console.log(`[reprise] ${found.totalCount} commission(s) validée(s) sans écriture au journal.`);
  for (const t of found.totalsByCurrency) console.log(`  ${t.currency} : ${t.count} commission(s), total ${t.total} (devises jamais additionnées)`);
  for (const c of found.candidates.slice(0, 20)) console.log(`  ${c.id}  partenaire ${c.partner_id}  ${c.amount} ${c.currency}  ${c.source_type}`);
  if (found.candidates.length > 20) console.log(`  … et ${found.candidates.length - 20} autre(s) dans ce lot.`);
  console.log(`[reprise] interrupteur referral_journal : ${(await journal.enabled()) ? "ouvert" : "COUPÉ (aucune écriture possible)"}.`);
  if (!opts.apply) {
    console.log("[reprise] SIMULATION : rien n'a été écrit. Relisez la liste, vérifiez une sauvegarde, puis relancez avec --apply --confirm=REPRENDRE.");
  } else {
    const done = await runBackfill(db, journal, { limit: opts.limit, actor: "cli" });
    console.log(`[reprise] écrit : ${done.written.length} ; déjà à jour : ${done.skipped.length} ; en échec : ${done.failed.length} (trace ${"REFERRAL_JOURNAL_BACKFILL"} dans ika_audit).`);
    for (const f of done.failed) console.log(`  ÉCHEC ${f.commissionId} : ${f.error}`);
    if (done.remaining > 0) console.log(`[reprise] il en reste ${done.remaining} : relancez pour le lot suivant.`);
    if (done.failed.length) process.exitCode = 1;
  }
} catch (error) {
  console.error("[reprise] échec :", error.message);
  process.exitCode = 1;
} finally {
  await db.close();
}
