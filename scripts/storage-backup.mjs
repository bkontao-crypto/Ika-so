// Sauvegarde et restauration des fichiers Supabase Storage.
//   node scripts/storage-backup.mjs <dossier>                              sauvegarde (lecture seule)
//   node scripts/storage-backup.mjs <dossier> --restore                    contrôle sans écrire
//   node scripts/storage-backup.mjs <dossier> --restore --apply --confirm=RESTAURER
// Variables : DATABASE_URL, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.
// ATTENTION : le dossier contient des justificatifs privés. Le chiffrer et ne jamais le mettre dans Git.
import { createDb } from "../server/db.js";
import { CAMPAIGN_BUCKET, campaignMediaFromEnv, withCampaignMedia } from "../server/lib/storage-all.js";
import { backupStorage, createExactPut, restoreStorage } from "../server/lib/storage-backup.js";
import { createSupabaseFileStorage } from "../server/lib/supabase-file-storage.js";

const [directory, ...flags] = process.argv.slice(2);
const has = (flag) => flags.includes(flag);
const { DATABASE_URL, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
if (!directory || directory.startsWith("--")) { console.error("[sauvegarde] indiquer un dossier."); process.exit(2); }
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) { console.error("[sauvegarde] SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont obligatoires."); process.exit(2); }
if (!has("--restore") && !DATABASE_URL) { console.error("[sauvegarde] DATABASE_URL est obligatoire."); process.exit(2); }
if (has("--apply") && !has("--confirm=RESTAURER")) { console.error("[sauvegarde] confirmation obligatoire : --confirm=RESTAURER"); process.exit(2); }

const storage = withCampaignMedia(createSupabaseFileStorage(), campaignMediaFromEnv());
const exactPut = createExactPut({ supabaseUrl: SUPABASE_URL, serviceRoleKey: SUPABASE_SERVICE_ROLE_KEY });
const campaignBucket = process.env.SUPABASE_CAMPAIGN_MEDIA_BUCKET || CAMPAIGN_BUCKET;
const put = (file) => exactPut(file.bucket === CAMPAIGN_BUCKET ? { ...file, bucket: campaignBucket } : file);
let db = null;
try {
  let result;
  if (has("--restore")) {
    result = await restoreStorage(storage, directory, { apply: has("--apply"), put });
  } else {
    db = createDb(DATABASE_URL);
    result = await backupStorage(db, storage, directory);
  }
  console.log(result);
  if (result.failed.length) process.exitCode = 1;
} catch (error) {
  console.error("[sauvegarde] échec :", error.message);
  process.exitCode = 1;
} finally {
  await db?.close();
}
