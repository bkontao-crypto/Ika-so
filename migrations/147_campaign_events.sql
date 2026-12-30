-- Événements de performance des campagnes sponsorisées (clics, contacts et messages envoyés).
-- Migration additive : aucune donnée existante n'est modifiée.
-- Retour arrière : scripts/rollback/147_campaign_events_down.sql
alter table ika_campaign_visitor_impressions add column if not exists country text;
alter table ika_campaign_visitor_impressions add column if not exists city text;
alter table ika_campaign_visitor_impressions add column if not exists commune text;
alter table ika_campaign_visitor_impressions add column if not exists neighborhood text;

create table if not exists ika_campaign_events (
  id bigserial primary key,
  campaign_id text not null references ika_campaigns(id) on delete cascade,
  event_type text not null check (event_type in ('CLICK', 'PHONE_CLICK', 'WHATSAPP_CLICK', 'CONTACT_CLICK', 'MESSAGE_SENT')),
  visitor_hash text check (visitor_hash is null or visitor_hash ~ '^[a-f0-9]{64}$'),
  placement text check (placement is null or placement in ('HOMEPAGE', 'CITY', 'NEIGHBORHOOD', 'CATEGORY', 'RECOMMENDATIONS')),
  country text,
  city text,
  commune text,
  neighborhood text,
  created_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object')
);

create index if not exists ika_campaign_events_campaign_time_idx
  on ika_campaign_events (campaign_id, created_at desc);
create index if not exists ika_campaign_events_campaign_type_time_idx
  on ika_campaign_events (campaign_id, event_type, created_at desc);
create index if not exists ika_campaign_events_campaign_visitor_idx
  on ika_campaign_events (campaign_id, event_type, visitor_hash, created_at desc)
  where visitor_hash is not null;
