import { CAMPAIGN_KEYS_SQL } from "./storage-all.js";

/** Efface de Supabase Storage les objets dont la ligne en base a disparu. Simulation par défaut. */
const KEY = /^supabase:([a-z0-9_-]+)\/(.+)$/;

export async function purgeStorageDeletions(db, fileStorage, { apply = false, limit = 200 } = {}) {
  const rows = await db.query("select storage_key from ika_storage_deletions order by attempts, queued_at limit $1", [limit]);
  const result = { queued: rows.length, removed: 0, kept: 0, failed: 0 };
  if (!apply) return result;
  if (!fileStorage) throw new Error("Supabase Storage non configuré : purge impossible.");
  const campaigns = new Set((await db.query(CAMPAIGN_KEYS_SQL)).map((r) => r.storage_key));
  for (const { storage_key: key } of rows) {
    const used = await db.query(
      "select 1 from stored_files where storage_key = $1 union all select 1 from ika_message_voices where storage_key = $1", [key]);
    const match = KEY.exec(key);
    try {
      if (used.length || campaigns.has(key)) result.kept += 1; // de nouveau référencé : on ne l'efface pas
      else if (match) { await fileStorage.remove({ bucket: match[1], objectKey: match[2] }); result.removed += 1; }
      else throw new Error("clé illisible");
      await db.query("delete from ika_storage_deletions where storage_key = $1", [key]);
    } catch {
      result.failed += 1;
      await db.query("update ika_storage_deletions set attempts = attempts + 1 where storage_key = $1", [key]);
    }
  }
  return result;
}

/** Purge périodique, coupée par défaut : elle efface réellement des objets (STORAGE_PURGE_AUTO=true pour l'activer). */
export function startScheduledStoragePurge(db, { fileStorage, logger, env = process.env, intervalMs = 3_600_000 } = {}) {
  if (env.STORAGE_PURGE_AUTO !== "true" || !fileStorage) return null;
  let running = false;
  const run = async () => {
    if (running) return;
    running = true;
    try {
      const result = await purgeStorageDeletions(db, fileStorage, { apply: true });
      if (result.queued) logger?.info("storage_purge", result);
    } catch (error) {
      logger?.error("storage_purge_failed", { code: /^[A-Z0-9_]{1,40}$/.test(error?.code ?? "") ? error.code : "ERROR" });
    } finally { running = false; }
  };
  const timer = setInterval(run, intervalMs);
  timer.unref();
  return { run, stop: () => clearInterval(timer) };
}
