-- Stockage objet privé pour les médias de campagne.
-- Les fichiers historiques restent dans BYTEA ; aucune donnée n'est déplacée ni supprimée.
-- Le stockage Supabase est activé uniquement pour les nouveaux médias explicitement routés vers cet adaptateur.
-- Retour arrière protégé : scripts/rollback/151_campaign_media_object_storage_down.sql

alter table stored_files
  add column if not exists storage_provider text not null default 'postgres',
  add column if not exists storage_bucket text,
  add column if not exists storage_path text;

alter table stored_files
  alter column content drop not null;

alter table stored_files
  drop constraint if exists stored_files_storage_location_check;

alter table stored_files
  add constraint stored_files_storage_location_check
  check (
    (storage_provider = 'postgres' and content is not null and storage_bucket is null and storage_path is null)
    or
    (storage_provider = 'supabase' and content is null and storage_bucket is not null and length(storage_bucket) between 1 and 100
      and storage_path is not null and length(storage_path) between 1 and 500)
  );

alter table stored_files
  drop constraint if exists stored_files_storage_provider_check;

alter table stored_files
  add constraint stored_files_storage_provider_check
  check (storage_provider in ('postgres', 'supabase'));

create index if not exists stored_files_storage_provider_idx
  on stored_files(storage_provider, created_at);

comment on column stored_files.storage_provider is
  'Emplacement du binaire : postgres (BYTEA historique) ou supabase (objet privé).';
comment on column stored_files.storage_bucket is
  'Bucket privé Supabase pour les fichiers dont storage_provider=supabase.';
comment on column stored_files.storage_path is
  'Chemin de l’objet privé Supabase ; ne jamais exposer directement une URL publique.';
