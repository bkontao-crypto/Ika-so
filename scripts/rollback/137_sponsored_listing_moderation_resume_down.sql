-- Retour arrière 137 : ne supprime aucun événement ; refuse si le nouvel événement est déjà utilisé.
begin;

do $$
begin
  if exists (
    select 1 from ika_campaign_automation_events
     where event = 'RESUMED_LISTING_RESTORED'
  ) then
    raise exception 'Rollback 137 refusé : des événements de reprise après rétablissement doivent être conservés.';
  end if;
end $$;

alter table ika_campaign_automation_events
  drop constraint if exists ika_campaign_automation_events_event_check;

alter table ika_campaign_automation_events
  add constraint ika_campaign_automation_events_event_check
  check (event in (
    'PAUSED_LISTING_EXPIRED',
    'PAUSED_LISTING_REVIEW',
    'RESUMED_LISTING_RENEWED'
  ));

delete from _migrations where name = '137_sponsored_listing_moderation_resume.sql';

commit;
