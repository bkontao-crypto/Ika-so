/**
 * Sauvegarde des fichiers qui vivent dans Supabase Storage : une sauvegarde de la base ne les contient pas.
 * La sauvegarde ne fait que lire. La restauration ne renvoie que les objets manquants, sans rien écraser.
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { CAMPAIGN_KEYS_SQL } from "./storage-all.js";

const KEY = /^supabase:([a-z0-9_-]+)\/([a-zA-Z0-9/_\-.]+)$/;
const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");
const parse = (storageKey) => {
  const match = KEY.exec(storageKey);
  if (!match || match[2].includes("..")) return null;
  return { bucket: match[1], objectKey: match[2] };
};

export async function backupStorage(db, fileStorage, directory) {
  const rows = await db.query(
    `select storage_key, mime_type from stored_files where storage_key like 'supabase:%'
     union select storage_key, mime_type from ika_message_voices where storage_key like 'supabase:%' order by 1`);
  rows.push(...await db.query(CAMPAIGN_KEYS_SQL));
  const entries = [];
  const failed = [];
  for (const row of rows) {
    const ref = parse(row.storage_key);
    try {
      if (!ref) throw new Error("clé illisible");
      const { buffer } = await fileStorage.download(ref);
      // Nom de fichier local dérivé de la clé : aucun chemin ne vient de l'extérieur.
      const file = `${sha256(row.storage_key)}.bin`;
      await mkdir(directory, { recursive: true });
      await writeFile(path.join(directory, file), buffer);
      entries.push({ storageKey: row.storage_key, mimeType: row.mime_type, file, size: buffer.length, sha256: sha256(buffer) });
    } catch (error) {
      failed.push({ storageKey: row.storage_key, reason: error.message });
    }
  }
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, "manifeste.json"), JSON.stringify({ createdAt: new Date().toISOString(), entries, failed }, null, 2));
  return { total: rows.length, saved: entries.length, failed };
}

/** Simulation par défaut : contrôle les copies et compte les objets absents de Storage. */
export async function restoreStorage(fileStorage, directory, { apply = false, put } = {}) {
  const { entries } = JSON.parse(await readFile(path.join(directory, "manifeste.json"), "utf8"));
  const result = { checked: 0, present: 0, missing: 0, restored: 0, failed: [] };
  for (const entry of entries) {
    const ref = parse(entry.storageKey);
    try {
      if (!ref || !/^[0-9a-f]{64}\.bin$/.test(entry.file)) throw new Error("entrée de manifeste illisible");
      const buffer = await readFile(path.join(directory, entry.file));
      if (sha256(buffer) !== entry.sha256) throw new Error("copie locale altérée");
      result.checked += 1;
      const exists = await fileStorage.download(ref).then(() => true, (error) => {
        if (error?.status === 404 || error?.status === 400) return false;
        throw error; // panne ou droits : on ne conclut pas à l'absence
      });
      if (exists) { result.present += 1; continue; }
      result.missing += 1;
      if (apply) { await put({ ...ref, buffer, mimeType: entry.mimeType }); result.restored += 1; }
    } catch (error) {
      result.failed.push({ storageKey: entry.storageKey, reason: error.message });
    }
  }
  return result;
}

/** Envoi à la même clé, sans remplacement (x-upsert: false). */
export function createExactPut({ supabaseUrl, serviceRoleKey, fetchImpl = globalThis.fetch }) {
  const base = new URL(supabaseUrl).origin;
  return async ({ bucket, objectKey, buffer, mimeType }) => {
    const encoded = objectKey.split("/").map(encodeURIComponent).join("/");
    const response = await fetchImpl(`${base}/storage/v1/object/${encodeURIComponent(bucket)}/${encoded}`, {
      method: "POST",
      headers: { apikey: serviceRoleKey, Authorization: `Bearer ${serviceRoleKey}`, "Content-Type": mimeType, "x-upsert": "false" },
      body: buffer,
    });
    if (!response.ok) throw new Error(`Restauration refusée : HTTP ${response.status}.`);
  };
}
