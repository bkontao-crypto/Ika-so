// Purge des statistiques brutes : MANUELLE. Simulation par défaut ; jamais appelée automatiquement. AUCUNE durée par défaut : elle reste à valider.
//   Simulation :   DATABASE_URL=… node scripts/purge-analytics.mjs --mois=N
//   Suppression :  DATABASE_URL=… node scripts/purge-analytics.mjs --mois=N --apply --confirm=PURGER
// Faites une sauvegarde AVANT --apply. Les chiffres calculés à partir des lignes supprimées (Observatoire, centre annonceur) diminueront.
import { RETENTION_CONFIRM_WORD, applyAnalyticsPurge, planAnalyticsPurge } from "../server/lib/retention.js";

const fail = (message) => { console.error(`[statistiques] ${message}`); process.exit(2); };
const args = process.argv.slice(2);
const apply = args.includes("--apply");
const confirm = args.find((a) => a.startsWith("--confirm="))?.slice("--confirm=".length) ?? "";
const raw = args.find((a) => a.startsWith("--mois="))?.slice("--mois=".length) ?? "";
const unknown = args.find((a) => a !== "--apply" && !a.startsWith("--confirm=") && !a.startsWith("--mois="));
if (unknown) fail(`option inconnue : ${unknown}`);
const months = Number(raw);
if (!/^\d+$/.test(raw) || months < 1 || months > 120) fail("--mois=N est obligatoire (entier de 1 à 120).");
if (apply && confirm !== RETENTION_CONFIRM_WORD) fail(`suppression refusée : ajoutez --confirm=${RETENTION_CONFIRM_WORD} après avoir relu la simulation et vérifié une sauvegarde.`);
if (!apply && confirm) fail("--confirm n'a de sens qu'avec --apply.");
if (!process.env.DATABASE_URL) fail("DATABASE_URL est obligatoire.");

const { createDb } = await import("../server/db.js");
const db = createDb(process.env.DATABASE_URL);
try {
  console.log(`[statistiques] ${await planAnalyticsPurge(db, months)} ligne(s) de plus de ${months} mois.`);
  if (!apply) console.log("[statistiques] SIMULATION : rien n'a été supprimé.");
  else console.log(`[statistiques] supprimé : ${await applyAnalyticsPurge(db, months)}. Trace RETENTION_PURGE dans ika_audit.`);
} catch (error) {
  console.error("[statistiques] échec :", error.message);
  process.exitCode = 1;
} finally {
  await db.close();
}
