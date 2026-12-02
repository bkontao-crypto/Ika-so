-- TASK-016 : pause automatique du sponsoring lorsque l'annonce liée n'est plus diffusable.
-- Migration additive ; dépend de 115_sponsored_campaign_pause_freeze.sql.
alter table ika_campaigns
  add column if not exists pause_reason text not null default 'MANUAL'
  check (pause_reason in ('MANUAL', 'LISTING_EXPIRED', 'LISTING_REVIEW'));

comment on column ika_campaigns.pause_reason is
  'Origine de la pause d''une campagne sponsorisée : manuelle, expiration récupérable ou contrôle Superadmin requis.';

create table if not exists ika_campaign_automation_events (
  id text primary key,
  campaign_id text not null,
  event text not null check (event in ('PAUSED_LISTING_EXPIRED', 'PAUSED_LISTING_REVIEW', 'RESUMED_LISTING_RENEWED')),
  note text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists ika_campaign_automation_events_campaign_idx
  on ika_campaign_automation_events (campaign_id, created_at desc);
