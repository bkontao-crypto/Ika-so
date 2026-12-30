-- Messages vocaux sur Supabase Storage et file d'attente des objets à effacer. Additive : aucune donnée modifiée.
-- Retour arrière : scripts/rollback/152_stockage_vocaux_et_purge_down.sql
alter table ika_message_voices add column if not exists storage_key text;
alter table ika_message_voices drop constraint if exists ika_message_voices_content_check;
alter table ika_message_voices add constraint ika_message_voices_content_check
  check (octet_length(content) <= 1048576 and (storage_key is not null or octet_length(content) >= 1));

-- Toute ligne effacée (compte supprimé, conservation échue, cascade) inscrit ici l'objet distant à effacer.
create table if not exists ika_storage_deletions (
  storage_key text primary key,
  queued_at timestamptz not null default now(),
  attempts integer not null default 0
);
alter table ika_storage_deletions enable row level security;

create or replace function ika_queue_storage_deletion() returns trigger language plpgsql as $$
begin
  if old.storage_key like 'supabase:%' then
    insert into ika_storage_deletions (storage_key) values (old.storage_key) on conflict do nothing;
  end if;
  return old;
end $$;

drop trigger if exists stored_files_queue_deletion on stored_files;
create trigger stored_files_queue_deletion after delete on stored_files for each row execute function ika_queue_storage_deletion();
drop trigger if exists ika_message_voices_queue_deletion on ika_message_voices;
create trigger ika_message_voices_queue_deletion after delete on ika_message_voices for each row execute function ika_queue_storage_deletion();

-- Médias de campagne : ils ne sont cités que par leur adresse.
create or replace function ika_queue_campaign_media_deletion() returns trigger language plpgsql as $$
begin
  insert into ika_storage_deletions (storage_key)
  select distinct 'supabase:campaign-media/campaigns/' || m[1] || '/' || m[2] || '/' || m[3]
    from regexp_matches(to_jsonb(old)::text, '/api/campaign-media/([A-Za-z0-9_-]+)/([A-Za-z0-9_-]+)/([0-9a-fA-F-]{36}\.[a-z0-9]{3,4})', 'g') m
  on conflict do nothing;
  return old;
end $$;
drop trigger if exists ika_campaigns_queue_deletion on ika_campaigns;
create trigger ika_campaigns_queue_deletion after delete on ika_campaigns for each row execute function ika_queue_campaign_media_deletion();
drop trigger if exists ika_campaign_events_queue_deletion on ika_campaign_moderation_events;
create trigger ika_campaign_events_queue_deletion after delete on ika_campaign_moderation_events for each row execute function ika_queue_campaign_media_deletion();
