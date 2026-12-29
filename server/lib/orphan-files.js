/**
 * Nettoyage des fichiers orphelins de `stored_files` — COMMANDE MANUELLE UNIQUEMENT (jamais de minuterie, jamais au démarrage).
 * La simulation et la suppression échouent de façon fermée si une table de référence attendue manque.
 * Par défaut : simulation. Suppression seulement avec --apply ET --confirm=SUPPRIMER.
 */
import { newId } from "./security.js";

export const ORPHAN_DEFAULT_MIN_AGE_HOURS = 72;
export const ORPHAN_MIN_AGE_FLOOR_HOURS = 24;
export const ORPHAN_DEFAULT_LIMIT = 200;
export const ORPHAN_MAX_LIMIT = 1000;
export const ORPHAN_CONFIRM_WORD = "SUPPRIMER";

const REQUIRED_REFERENCE_TABLES = [
  "stored_files",
  "ika_listings",
  "ika_listing_photos",
  "ika_proofs",
  "ika_transaction_proofs",
  "ika_advertiser_applications",
  "ika_advertiser_profiles",
  "ika_homepage_settings",
  "ika_partners",
  "ika_publication_photos",
  "ika_publications",
  "ika_star_documents",
  "ika_message_attachments",
  "ika_campaigns",
  "ika_campaign_moderation_events",
  "ika_settings",
  "ika_audit",
  "ika_inspection_photos",
];

/** Évite toute classification partielle lorsque le schéma réel ne couvre pas toutes les références connues. */
async function assertOrphanSchemaReady(db) {
  const rows = await db.query(
    "select table_name from information_schema.tables where table_schema = 'public' and table_name = any($1::text[])",
    [REQUIRED_REFERENCE_TABLES],
  );
  const present = new Set(rows.map((row) => row.table_name));
  const missing = REQUIRED_REFERENCE_TABLES.filter((name) => !present.has(name));
  if (missing.length) {
    throw new Error(
      `Simulation/suppression des fichiers orphelins bloquée : tables de référence absentes (${missing.join(", ")}). Réconciliez d'abord les migrations et le schéma ; aucun fichier n'a été traité.`,
    );
  }
}

/** Conditions « aucune référence connue » : partagées par la simulation ET la suppression. */
const UNREFERENCED = `
  not exists (select 1 from ika_listings l where lower(l.image_url) = '/api/media/' || f.id::text)
  and not exists (select 1 from ika_listing_photos p where lower(p.url) = '/api/media/' || f.id::text)
  and not exists (select 1 from ika_proofs pr where pr.file_id = f.id)
  and not exists (select 1 from ika_transaction_proofs tp where tp.file_id = f.id)
  and not exists (select 1 from ika_publications pub where lower(pub.image_url) = '/api/media/' || f.id::text)
  and not exists (select 1 from ika_advertiser_applications ad, jsonb_array_elements(coalesce(ad.documents, '[]'::jsonb)) d where d->>'fileId' = f.id::text)
  and not exists (select 1 from ika_advertiser_profiles ap where lower(ap.cover_url) = '/api/media/' || f.id::text or lower(ap.avatar_url) = '/api/media/' || f.id::text)
  and not exists (select 1 from ika_homepage_settings hs where lower(hs.config->>'image') = '/api/media/' || f.id::text or lower(hs.config->>'pending_image') = '/api/media/' || f.id::text)
  and not exists (select 1 from ika_partners pt where lower(pt.logo_url) = '/api/media/' || f.id::text)
  and not exists (select 1 from ika_publication_photos pp where lower(pp.url) = '/api/media/' || f.id::text)
  and not exists (select 1 from ika_star_documents sd where sd.file_id = f.id)
  and not exists (select 1 from ika_message_attachments ma where ma.file_id = f.id)
  and not exists (select 1 from ika_campaigns ca where lower(ca.image_url) = '/api/media/' || f.id::text)
  and not exists (
    select 1 from ika_campaign_moderation_events ce
    where ce.details::text like '%' || '/api/media/' || f.id::text || '%'
  )
  and not exists (
    select 1 from ika_settings st
    where st.key in ('platform_logo', 'home_published_images')
      and position('/api/media/' || f.id::text in st.value) > 0
  )
  and not exists (
    select 1 from ika_homepage_settings hs
    where position('/api/media/' || f.id::text in hs.config::text) > 0
  )
  and not exists (select 1 from ika_inspection_photos ip where ip.file_id = f.id)`;

export function parseCleanupArgs(argv) {
  const opts = { apply: false, confirm: "", minAgeHours: ORPHAN_DEFAULT_MIN_AGE_HOURS, limit: ORPHAN_DEFAULT_LIMIT };
  for (const arg of argv) {
    if (arg === "--apply") opts.apply = true;
    else if (arg.startsWith("--confirm=")) opts.confirm = arg.slice("--confirm=".length);
    else if (arg.startsWith("--min-age-hours=")) opts.minAgeHours = Number(arg.slice("--min-age-hours=".length));
    else if (arg.startsWith("--limit=")) opts.limit = Number(arg.slice("--limit=".length));
    else throw new Error(`Option inconnue : ${arg}`);
  }
  if (!Number.isInteger(opts.minAgeHours) || opts.minAgeHours < ORPHAN_MIN_AGE_FLOOR_HOURS) {
    throw new Error(`--min-age-hours doit être un entier d'au moins ${ORPHAN_MIN_AGE_FLOOR_HOURS}.`);
  }
  if (!Number.isInteger(opts.limit) || opts.limit < 1 || opts.limit > ORPHAN_MAX_LIMIT) {
    throw new Error(`--limit doit être un entier entre 1 et ${ORPHAN_MAX_LIMIT}.`);
  }
  if (opts.apply && opts.confirm !== ORPHAN_CONFIRM_WORD) {
    throw new Error(`Suppression refusée : ajoutez --confirm=${ORPHAN_CONFIRM_WORD} (après avoir relu la simulation et vérifié une sauvegarde).`);
  }
  if (!opts.apply && opts.confirm) throw new Error("--confirm n'a de sens qu'avec --apply.");
  return opts;
}

/** Simulation : liste (sans contenu binaire) les orphelins les plus anciens d'abord. Ne modifie rien. */
export async function findOrphans(db, { minAgeHours = ORPHAN_DEFAULT_MIN_AGE_HOURS, limit = ORPHAN_DEFAULT_LIMIT } = {}) {
  await assertOrphanSchemaReady(db);
  const rows = await db.query(
    `select f.id::text as id, f.mime_type, f.file_size, f.created_at,
            case when f.storage_key like 'supabase:%' then 'supabase' else 'database' end as storage_type
     from stored_files f
     where f.created_at < now() - ($1::int * interval '1 hour') and ${UNREFERENCED}
     order by f.created_at asc, f.id asc
     limit $2`,
    [minAgeHours, limit],
  );
  const total = await db.query(
    `select count(*)::bigint as n, coalesce(sum(f.file_size), 0)::bigint as bytes
     from stored_files f
     where f.created_at < now() - ($1::int * interval '1 hour') and ${UNREFERENCED}`,
    [minAgeHours],
  );
  return { candidates: rows, totalCount: Number(total[0].n), totalBytes: Number(total[0].bytes) };
}

/**
 * Suppression : un seul lot, dans une transaction. Les conditions sont revérifiées dans la sélection verrouillée
 * du DELETE lui-même. Le schéma est vérifié avant toute opération et la trace d'audit reste transactionnelle.
 */
export async function deleteOrphans(db, { minAgeHours = ORPHAN_DEFAULT_MIN_AGE_HOURS, limit = ORPHAN_DEFAULT_LIMIT, actor = "cli", fileStorage = null } = {}) {
  return db.transaction(async (tx) => {
    await assertOrphanSchemaReady(tx);
    const candidates = await tx.query(
      `select f.id::text as id, f.storage_key, f.file_size
       from stored_files f
       where f.created_at < now() - ($1::int * interval '1 hour') and ${UNREFERENCED}
       order by f.created_at asc, f.id asc
       limit $2
       for update of f skip locked`,
      [minAgeHours, limit],
    );
    const deleted = [];
    let pending = 0;
    for (const file of candidates) {
      const key = String(file.storage_key ?? "");
      if (key.startsWith("supabase:")) {
        const match = /^supabase:([a-z0-9_-]+)\/(.+)$/i.exec(key);
        if (!match || !fileStorage) {
          pending += 1;
          continue;
        }
        try {
          await fileStorage.remove({ bucket: match[1], objectKey: match[2] });
        } catch {
          pending += 1;
          continue;
        }
      }
      const rows = await tx.query(
        `delete from stored_files f
         where f.id = $1::uuid and ${UNREFERENCED}
         returning f.id::text as id, f.file_size`,
        [file.id],
      );
      if (rows[0]) deleted.push(rows[0]);
      else pending += 1;
    }
    const bytes = deleted.reduce((sum, r) => sum + Number(r.file_size), 0);
    await tx.query(
      "insert into ika_audit (id, actor_id, action, listing_id, note) values ($1, $2, 'ORPHAN_FILES_DELETE', null, $3)",
      [newId("aud"), actor, `${deleted.length} fichier(s), ${bytes} octets, âge min ${minAgeHours} h, ${pending} en attente`],
    );
    return { deletedCount: deleted.length, deletedBytes: bytes, pendingCount: pending, ids: deleted.map((r) => r.id) };
  });
}
