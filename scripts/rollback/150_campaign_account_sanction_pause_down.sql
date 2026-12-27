-- Retour arrière 150 : refuse de supprimer un historique de sanction de campagnes.
begin;

do $$
begin
  if exists (select 1 from ika_campaigns where pause_reason = 'ACCOUNT_RESTRICTED') then
    raise exception 'Rollback 150 refusé : des campagnes sont encore en pause pour sanction du compte.';
  end if;
  if exists (
    select 1 from ika_campaign_automation_events
     where event in ('PAUSED_ACCOUNT_RESTRICTED', 'RESUMED_ACCOUNT_RESTORED')
  ) then
    raise exception 'Rollback 150 refusé : l''historique des pauses/reprises pour sanction doit être conservé.';
  end if;
end $$;

alter table ika_campaigns
  drop constraint if exists ika_campaigns_pause_reason_check;
alter table ika_campaigns
  add constraint ika_campaigns_pause_reason_check
  check (pause_reason in ('MANUAL', 'LISTING_EXPIRED', 'LISTING_REVIEW', 'CAMPAIGN_REVIEW'));

alter table ika_campaign_automation_events
  drop constraint if exists ika_campaign_automation_events_event_check;
alter table ika_campaign_automation_events
  add constraint ika_campaign_automation_events_event_check
  check (event in (
    'PAUSED_LISTING_EXPIRED',
    'PAUSED_LISTING_REVIEW',
    'RESUMED_LISTING_RENEWED',
    'RESUMED_LISTING_RESTORED',
    'PAUSED_CAMPAIGN_REVIEW',
    'RESUMED_CAMPAIGN_REVIEW'
  ));

delete from _migrations where name = '150_campaign_account_sanction_pause.sql';
commit;
