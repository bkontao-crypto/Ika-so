-- TASK sponsoring : distinguer une pause pour révision de campagne d'une pause manuelle ou liée à l'annonce.
-- Additive : aucune campagne ni aucun événement existant n'est supprimé.
-- Retour arrière : scripts/rollback/148_campaign_moderation_auto_resume_down.sql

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

comment on column ika_campaigns.pause_reason is
  'Origine de la pause : manuelle, indisponibilité de l''annonce liée ou révision de la campagne publicitaire.';
