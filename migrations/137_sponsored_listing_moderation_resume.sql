-- TASK-016 : distinguer la reprise automatique après rétablissement d'une annonce.
-- Additive : conserve l'historique existant et autorise une nouvelle valeur d'événement.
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
