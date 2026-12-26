-- Retour arrière 148 : refuse si des campagnes ou événements utilisent encore CAMPAIGN_REVIEW.
begin;

do $$
begin
  if exists (select 1 from ika_campaigns where pause_reason = 'CAMPAIGN_REVIEW') then
    raise exception 'Rollback 148 refusé : des campagnes sont encore en pause pour révision de campagne.';
  end if;
  if exists (select 1 from ika_campaign_automation_events where event in ('PAUSED_CAMPAIGN_REVIEW', 'RESUMED_CAMPAIGN_REVIEW')) then
    raise exception 'Rollback 148 refusé : l''historique de reprise après modération doit être conservé.';
  end if;
end $$;

alter table ika_campaigns
  drop constraint if exists ika_campaigns_pause_reason_check;
alter table ika_campaigns
  add constraint ika_campaigns_pause_reason_check
  check (pause_reason in ('MANUAL', 'LISTING_EXPIRED', 'LISTING_REVIEW'));

alter table ika_campaign_automation_events
  drop constraint if exists ika_campaign_automation_events_event_check;
alter table ika_campaign_automation_events
  add constraint ika_campaign_automation_events_event_check
  check (event in (
    'PAUSED_LISTING_EXPIRED',
    'PAUSED_LISTING_REVIEW',
    'RESUMED_LISTING_RENEWED',
    'RESUMED_LISTING_RESTORED'
  ));

delete from _migrations where name = '148_campaign_moderation_auto_resume.sql';
commit;
