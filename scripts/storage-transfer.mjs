// Transfert, retour arrière et purge Supabase Storage. SIMULATION par défaut.
//   node scripts/storage-transfer.mjs                                  simulation du transfert
//   node scripts/storage-transfer.mjs --apply --confirm=TRANSFERER     transfert (--limit=20)
//   (ajouter --voices pour les anciens messages vocaux)
//   node scripts/storage-transfer.mjs --rollback=manifeste.jsonl --confirm=RESTAURER
//   node scripts/storage-transfer.mjs --purge [--apply --confirm=EFFACER]
// Variables : DATABASE_URL, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.
import { appendFile, readFile } from "node:fs/promises";
import { createDb } from "../server/db.js";
import { purgeStorageDeletions } from "../server/lib/storage-purge.js";
import { campaignMediaFromEnv, withCampaignMedia } from "../server/lib/storage-all.js";
import { rollbackTransfer, transferFiles, transferVoices } from "../server/lib/storage-transfer.js";
import { createSupabaseFileStorage } from "../server/lib/supabase-file-storage.js";

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split("=")));
const has = (name) => Object.hasOwn(args, name);
const apply = has("apply");
const needs = has("rollback") ? "RESTAURER" : apply ? (has("purge") ? "EFFACER" : "TRANSFERER") : null;
if (needs && args.confirm !== needs) { console.error(`[storage] confirmation obligatoire : --confirm=${needs}`); process.exit(2); }
const limit = Number(args.limit ?? 20);
if (!Number.isInteger(limit) || limit < 1 || limit > 500) { console.error("[storage] --limit : entre 1 et 500."); process.exit(2); }
if (!process.env.DATABASE_URL) { console.error("[storage] DATABASE_URL est obligatoire."); process.exit(2); }

const db = createDb(process.env.DATABASE_URL);
try {
  const storage = process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY ? withCampaignMedia(createSupabaseFileStorage(), campaignMediaFromEnv()) : null;
  if (has("rollback")) {
    const lines = (await readFile(args.rollback, "utf8")).split("\n").filter(Boolean);
    console.log(await rollbackTransfer(db, lines.map((line) => JSON.parse(line))));
  } else if (has("purge")) {
    console.log(await purgeStorageDeletions(db, storage, { apply, limit }));
  } else {
    const manifest = `manifeste-transfert-${Date.now()}.jsonl`;
    console.log(await (has("voices") ? transferVoices : transferFiles)(db, storage, { apply, limit, record: (entry) => appendFile(manifest, `${JSON.stringify(entry)}\n`) }));
    if (apply) console.log(`[storage] manifeste (à conserver pour un retour arrière) : ${manifest}`);
  }
  if (!apply && !has("rollback")) console.log("[storage] SIMULATION : rien n'a été modifié.");
} catch (error) {
  console.error("[storage] échec :", error.message);
  process.exitCode = 1;
} finally {
  await db.close();
}
