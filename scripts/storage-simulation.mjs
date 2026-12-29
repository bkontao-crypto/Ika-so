// Simulation du transfert vers Supabase Storage. N'écrit RIEN en base ni dans Storage.
//   DATABASE_URL=… node scripts/storage-simulation.mjs
// Avec SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY : ajoute l'inventaire des objets des quatre buckets.
// Le rapport est écrit dans rapport-simulation-storage.json (ni contenu de fichier, ni secret).
import { writeFile } from "node:fs/promises";
import { createDb } from "../server/db.js";
import { listBucketObjects, simulateTransfer } from "../server/lib/storage-simulation.js";
import { SUPABASE_FILE_BUCKETS } from "../server/lib/supabase-file-storage.js";

const { DATABASE_URL, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
if (!DATABASE_URL) { console.error("[simulation] DATABASE_URL est obligatoire."); process.exit(2); }

const db = createDb(DATABASE_URL);
try {
  const report = await simulateTransfer(db);
  console.log(`[simulation] ${report.totalFiles} fichier(s) à transférer, ${report.totalBytes} octets.`);
  console.log("  par état   :", report.byStatus);
  console.log("  par bucket :", report.byBucket);
  console.log("  justificatifs en texte (ika_proofs) :", report.legacyProofs);
  if (report.missingTables.length) console.log("  tables absentes :", report.missingTables.join(", "));
  if (SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY) {
    report.objects = await listBucketObjects({ supabaseUrl: SUPABASE_URL, serviceRoleKey: SUPABASE_SERVICE_ROLE_KEY, buckets: Object.values(SUPABASE_FILE_BUCKETS) });
    console.log(`  objets déjà présents dans les buckets : ${report.objects.length}`);
  } else console.log("  inventaire des buckets non fait (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY absents).");
  await writeFile("rapport-simulation-storage.json", JSON.stringify(report, null, 2));
  console.log("[simulation] rapport : rapport-simulation-storage.json. Rien n'a été modifié.");
} catch (error) {
  console.error("[simulation] échec :", error.message);
  process.exitCode = 1;
} finally {
  await db.close();
}
