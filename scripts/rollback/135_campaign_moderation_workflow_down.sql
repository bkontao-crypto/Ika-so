-- Retour arrière de 135_campaign_moderation_workflow.sql.
-- Refus de supprimer tout dossier ou événement de modération déjà enregistré.
begin;
do $$
begin
  if exists (select 1 from ika_campaign_moderation_events) then
    raise exception 'Rollback 135 refusé : des événements de modération publicitaire existent.';
  end if;
  if exists (select 1 from ika_campaign_moderation_cases) then
    raise exception 'Rollback 135 refusé : des dossiers de modération publicitaire existent.';
  end if;
end;
$$;

drop trigger if exists ika_campaign_moderation_events_no_change on ika_campaign_moderation_events;
drop trigger if exists ika_campaign_moderation_events_no_truncate on ika_campaign_moderation_events;
drop function if exists ika_campaign_moderation_events_guard_fn();
drop trigger if exists ika_campaign_moderation_cases_guard on ika_campaign_moderation_cases;
drop function if exists ika_campaign_moderation_cases_guard_fn();
drop table if exists ika_campaign_moderation_events;
drop table if exists ika_campaign_moderation_cases;

delete from _migrations where name = '135_campaign_moderation_workflow.sql';
commit;
