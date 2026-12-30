/**
 * Transfert des anciens fichiers vers Supabase Storage. Simulation par défaut.
 * Le contenu BYTEA est CONSERVÉ : revenir en arrière consiste à remettre l'ancienne clé.
 */
import { createHash } from "node:crypto";
import { simulateTransfer } from "./storage-simulation.js";

const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");
const KEY = /^supabase:([a-z0-9_-]+)\/(.+)$/;

export async function transferFiles(db, fileStorage, { apply = false, limit = 20, record = async () => {} } = {}) {
  const report = await simulateTransfer(db);
  const ready = report.files.filter((f) => f.status === "PRÊT").slice(0, limit);
  const result = { eligible: ready.length, transferred: 0, failed: [] };
  if (!apply) return result;
  if (!fileStorage) throw new Error("Supabase Storage non configuré : transfert impossible.");
  for (const file of ready) {
    let remote = null;
    let switched = false;
    try {
      const [row] = await db.query("select storage_key, content, mime_type from stored_files where id = $1", [file.id]);
      if (!row || row.storage_key.startsWith("supabase:") || sha256(row.content) !== file.sha256) throw new Error("fichier modifié depuis la simulation");
      remote = await fileStorage.upload({ bucket: file.bucket, folder: `legacy/${file.id}`, buffer: row.content, mimeType: row.mime_type });
      const copy = await fileStorage.download(remote);
      if (sha256(copy.buffer) !== file.sha256) throw new Error("empreinte différente après envoi");
      const storageKey = `supabase:${remote.bucket}/${remote.objectKey}`;
      await record({ id: file.id, previousKey: row.storage_key, storageKey, sha256: file.sha256 }); // avant la bascule
      const updated = await db.query("update stored_files set storage_key = $1 where id = $2 and storage_key = $3 returning id", [storageKey, file.id, row.storage_key]);
      if (!updated.length) throw new Error("bascule refusée : fichier modifié");
      switched = true;
      result.transferred += 1;
    } catch (error) {
      if (remote && !switched) await fileStorage.remove(remote).catch(() => undefined);
      result.failed.push({ id: file.id, reason: error.message });
    }
  }
  return result;
}

/** Anciens messages vocaux : mêmes garanties (copie vérifiée, contenu conservé, manifeste). */
export async function transferVoices(db, fileStorage, { apply = false, limit = 20, record = async () => {} } = {}) {
  const ids = await db.query("select message_id from ika_message_voices where storage_key is null order by message_id limit $1", [limit]);
  const result = { eligible: ids.length, transferred: 0, failed: [] };
  if (!apply) return result;
  if (!fileStorage) throw new Error("Supabase Storage non configuré : transfert impossible.");
  for (const { message_id: id } of ids) {
    let remote = null;
    let switched = false;
    try {
      const [row] = await db.query("select content, mime_type from ika_message_voices where message_id = $1 and storage_key is null", [id]);
      if (!row) throw new Error("vocal modifié depuis la sélection");
      const hash = sha256(row.content);
      remote = await fileStorage.upload({ bucket: "message-attachments", folder: `voices/legacy/${id}`, buffer: row.content, mimeType: row.mime_type });
      if (sha256((await fileStorage.download(remote)).buffer) !== hash) throw new Error("empreinte différente après envoi");
      const storageKey = `supabase:${remote.bucket}/${remote.objectKey}`;
      await record({ type: "voice", id, previousKey: null, storageKey, sha256: hash });
      const updated = await db.query("update ika_message_voices set storage_key = $1 where message_id = $2 and storage_key is null returning message_id", [storageKey, id]);
      if (!updated.length) throw new Error("bascule refusée : vocal modifié");
      switched = true;
      result.transferred += 1;
    } catch (error) {
      if (remote && !switched) await fileStorage.remove(remote).catch(() => undefined);
      result.failed.push({ id, reason: error.message });
    }
  }
  return result;
}

/** Remet les anciennes clés à partir du manifeste ; l'objet distant rejoint la file de purge. */
export async function rollbackTransfer(db, entries) {
  let restored = 0;
  for (const { type, id, previousKey, storageKey } of entries) {
    if (!KEY.test(storageKey)) continue;
    await db.transaction(async (tx) => {
      const rows = type === "voice"
        ? await tx.query("update ika_message_voices set storage_key = null where message_id = $1 and storage_key = $2 and octet_length(content) > 0 returning message_id", [id, storageKey])
        : await tx.query("update stored_files set storage_key = $1 where id = $2 and storage_key = $3 and octet_length(content) > 0 returning id", [previousKey, id, storageKey]);
      if (!rows.length) return;
      await tx.query("insert into ika_storage_deletions (storage_key) values ($1) on conflict do nothing", [storageKey]);
      restored += 1;
    });
  }
  return { restored };
}
