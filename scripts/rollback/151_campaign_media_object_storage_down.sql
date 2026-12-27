-- Retour arrière 151 : aucun objet Supabase ni aucune métadonnée associée ne sont supprimés.
begin;

do $$
begin
  if exists (select 1 from stored_files where storage_provider = 'supabase') then
    raise exception 'Rollback 151 refusé : des fichiers utilisent encore Supabase Storage. Migrez-les vers PostgreSQL avant le retour arrière.';
  end if;
end $$;

alter table stored_files drop constraint if exists stored_files_storage_location_check;
alter table stored_files drop constraint if exists stored_files_storage_provider_check;
drop index if exists stored_files_storage_provider_idx;
alter table stored_files drop column if exists storage_path;
alter table stored_files drop column if exists storage_bucket;
alter table stored_files drop column if exists storage_provider;
alter table stored_files alter column content set not null;

delete from _migrations where name = '151_campaign_media_object_storage.sql';
commit;
