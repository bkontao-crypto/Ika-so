/**
 * Préparation du transfert des anciens fichiers (BYTEA) vers Supabase Storage.
 * LECTURE SEULE : aucune écriture en base ni dans Storage. La transaction est déclarée « read only ».
 */
import { createHash } from "node:crypto";

const PRIVATE = "private-documents";
const MESSAGES = "message-attachments";
const PUBLIC = "public-media";
const MAGIC = {
  "image/jpeg": (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  "image/png": (b) => b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
  "image/webp": (b) => b.length >= 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP",
  "application/pdf": (b) => b.subarray(0, 5).toString("ascii") === "%PDF-",
};

const byId = (table, column, bucket) => ({ table, column, bucket, sql: `select distinct ${column}::text as id from ${table} where ${column}::text = any($1::text[])` });
const byUrl = (table, column, bucket) => ({ table, column, bucket, sql: `select distinct i.id from unnest($1::text[]) as i(id) join ${table} t on lower(t.${column}) = '/api/media/' || i.id` });
const byText = (table, column, bucket, where = "true") => ({ table, column, bucket, sql: `select distinct i.id from unnest($1::text[]) as i(id) join ${table} t on position('/api/media/' || i.id in t.${column}::text) > 0 where ${where}` });

/** Mêmes sources de référence que le nettoyage des orphelins, avec le bucket cible de chacune. */
export const REFERENCE_SOURCES = [
  byId("ika_proofs", "file_id", PRIVATE),
  byId("ika_transaction_proofs", "file_id", PRIVATE),
  byId("ika_star_documents", "file_id", PRIVATE),
  byId("ika_inspection_photos", "file_id", PRIVATE),
  { table: "ika_advertiser_applications", column: "documents", bucket: PRIVATE,
    sql: "select distinct d->>'fileId' as id from ika_advertiser_applications a, jsonb_array_elements(coalesce(a.documents, '[]'::jsonb)) d where d->>'fileId' = any($1::text[])" },
  byId("ika_message_attachments", "file_id", MESSAGES),
  byUrl("ika_listings", "image_url", PUBLIC),
  byUrl("ika_listing_photos", "url", PUBLIC),
  byUrl("ika_publications", "image_url", PUBLIC),
  byUrl("ika_publication_photos", "url", PUBLIC),
  byUrl("ika_advertiser_profiles", "cover_url", PUBLIC),
  byUrl("ika_advertiser_profiles", "avatar_url", PUBLIC),
  byUrl("ika_partners", "logo_url", PUBLIC),
  byUrl("ika_campaigns", "image_url", PUBLIC),
  byText("ika_campaign_moderation_events", "details", PUBLIC),
  byText("ika_homepage_settings", "config", PUBLIC),
  byText("ika_settings", "value", PUBLIC),
];

export async function simulateTransfer(db) {
  return db.transaction(async (tx) => {
    await tx.query("set transaction read only");
    const files = await tx.query(
      `select id::text as id, mime_type, file_size, created_at
         from stored_files where storage_key not like 'supabase:%' order by created_at, id`);
    const present = new Set((await tx.query(
      "select table_name from information_schema.tables where table_schema = 'public' and table_name = any($1::text[])",
      [REFERENCE_SOURCES.map((s) => s.table)])).map((r) => r.table_name));
    const missingTables = [...new Set(REFERENCE_SOURCES.map((s) => s.table).filter((t) => !present.has(t)))];
    const ids = files.map((f) => f.id);
    const references = new Map(ids.map((id) => [id, []]));
    for (const source of REFERENCE_SOURCES) {
      if (!present.has(source.table)) continue;
      for (const row of await tx.query(source.sql, [ids])) {
        references.get(row.id)?.push({ table: source.table, column: source.column, bucket: source.bucket });
      }
    }
    const rows = [];
    for (const file of files) {
      // Un seul contenu en mémoire à la fois.
      const [stored] = await tx.query("select content from stored_files where id = $1", [file.id]);
      const content = Buffer.from(stored?.content ?? []);
      const refs = references.get(file.id);
      const buckets = [...new Set(refs.map((r) => r.bucket))];
      const problems = [];
      if (content.length !== Number(file.file_size)) problems.push("taille différente de la taille déclarée");
      if (!MAGIC[file.mime_type]?.(content)) problems.push("contenu incompatible avec le type MIME");
      // Plusieurs usages : le bucket le plus privé l'emporte, et un humain confirme.
      const bucket = [PRIVATE, MESSAGES, PUBLIC].find((b) => buckets.includes(b)) ?? null;
      let status = "PRÊT";
      if (problems.length) status = "BLOQUÉ";
      else if (!refs.length) status = missingTables.length ? "INDÉTERMINÉ" : "SANS RÉFÉRENCE";
      else if (buckets.length > 1) status = "À CONFIRMER";
      rows.push({
        id: file.id, mimeType: file.mime_type, size: content.length, createdAt: new Date(file.created_at).toISOString(),
        sha256: createHash("sha256").update(content).digest("hex"),
        bucket, folder: bucket ? `legacy/${file.id}` : null,
        references: refs.map((r) => `${r.table}.${r.column}`), status, problems,
      });
    }
    // Anciens justificatifs encore stockés en texte, hors de stored_files : comptés, pas transférés.
    const textColumns = await tx.query("select column_name from information_schema.columns where table_schema = 'public' and table_name = 'ika_proofs' and column_name in ('file_data', 'legacy_file_data')");
    const legacyProofs = {};
    for (const { column_name: column } of textColumns) {
      const [r] = await tx.query(`select count(*)::int as n, coalesce(sum(octet_length(${column})), 0)::bigint as bytes from ika_proofs where coalesce(${column}, '') <> ''`);
      legacyProofs[column] = { count: r.n, bytes: Number(r.bytes) };
    }
    const count = (key) => rows.reduce((acc, r) => ({ ...acc, [r[key] ?? "aucun"]: (acc[r[key] ?? "aucun"] ?? 0) + 1 }), {});
    return { generatedAt: new Date().toISOString(), totalFiles: rows.length, totalBytes: rows.reduce((n, r) => n + r.size, 0), byStatus: count("status"), byBucket: count("bucket"), missingTables, legacyProofs, files: rows };
  });
}

/** Liste tous les objets des buckets (API « list » de Supabase : lecture seule). */
export async function listBucketObjects({ supabaseUrl, serviceRoleKey, buckets, fetchImpl = globalThis.fetch, pageSize = 100 }) {
  const base = new URL(supabaseUrl).origin;
  const objects = [];
  for (const bucket of buckets) {
    const folders = [""];
    while (folders.length) {
      const prefix = folders.shift();
      for (let offset = 0; ; offset += pageSize) {
        const response = await fetchImpl(`${base}/storage/v1/object/list/${encodeURIComponent(bucket)}`, {
          method: "POST",
          headers: { apikey: serviceRoleKey, Authorization: `Bearer ${serviceRoleKey}`, "Content-Type": "application/json" },
          body: JSON.stringify({ prefix, limit: pageSize, offset, sortBy: { column: "name", order: "asc" } }),
        });
        if (!response.ok) throw new Error(`Inventaire de « ${bucket} » impossible : HTTP ${response.status}.`);
        const page = await response.json();
        for (const entry of page) {
          const key = prefix ? `${prefix}/${entry.name}` : entry.name;
          if (entry.id === null) folders.push(key); // dossier
          else objects.push({ bucket, key, size: entry.metadata?.size ?? null, mimeType: entry.metadata?.mimetype ?? null, createdAt: entry.created_at ?? null });
        }
        if (page.length < pageSize) break;
      }
    }
  }
  return objects;
}
