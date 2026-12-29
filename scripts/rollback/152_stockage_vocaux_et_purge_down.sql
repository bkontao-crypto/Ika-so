-- Retour arrière de 152. Refusé si des vocaux vivent déjà dans Storage : les rapatrier d'abord.
begin;
do $$ begin
  if exists (select 1 from ika_message_voices where octet_length(content) = 0) then
    raise exception 'Des messages vocaux sont uniquement dans Supabase Storage : retour arrière refusé.';
  end if;
end $$;
drop trigger if exists stored_files_queue_deletion on stored_files;
drop trigger if exists ika_message_voices_queue_deletion on ika_message_voices;
drop function if exists ika_queue_storage_deletion();
drop trigger if exists ika_campaigns_queue_deletion on ika_campaigns;
drop trigger if exists ika_campaign_events_queue_deletion on ika_campaign_moderation_events;
drop function if exists ika_queue_campaign_media_deletion();
drop table if exists ika_storage_deletions;
alter table ika_message_voices drop constraint if exists ika_message_voices_content_check;
alter table ika_message_voices add constraint ika_message_voices_content_check check (octet_length(content) between 1 and 1048576);
alter table ika_message_voices drop column if exists storage_key;
delete from _migrations where name = '152_stockage_vocaux_et_purge.sql';
commit;
