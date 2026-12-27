-- TASK sponsoring : geler et reprendre les campagnes payées lors d'une sanction du compte annonceur.
-- Dépend de 115 (pause_started_at/paused_duration_ms) et 148 (causes de pause et journal automatisé).
-- Migration additive : aucun historique, commande ou paiement n'est supprimé.
-- Retour arrière : scripts/rollback/150_campaign_account_sanction_pause_down.sql

alter table ika_campaigns
  drop constraint if exists ika_campaigns_pause_reason_check;

alter table ika_campaigns
  add constraint ika_campaigns_pause_reason_check
  check (pause_reason in (
    'MANUAL',
    'LISTING_EXPIRED',
    'LISTING_REVIEW',
    'CAMPAIGN_REVIEW',
    'ACCOUNT_RESTRICTED'
  ));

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
    'RESUMED_CAMPAIGN_REVIEW',
    'PAUSED_ACCOUNT_RESTRICTED',
    'RESUMED_ACCOUNT_RESTORED'
  ));

comment on column ika_campaigns.pause_reason is
  'Origine de la pause : manuelle, annonce liée, révision de campagne ou sanction du compte annonceur.';

