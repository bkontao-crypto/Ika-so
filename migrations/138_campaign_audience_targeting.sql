-- TASK-050 : ciblage territorial, fréquence par visiteur et équité de diffusion.
-- Migration additive ; aucune campagne, commande, tarification ou donnée existante n'est supprimée.
-- Retour arrière : scripts/rollback/138_campaign_audience_targeting_down.sql

alter table ika_campaigns add column if not exists sponsored_country text;
alter table ika_campaigns add column if not exists sponsored_commune text;

create table if not exists ika_campaign_visitor_impressions (
  id bigserial primary key,
  campaign_id text not null references ika_campaigns(id) on delete cascade,
  visitor_hash char(64) not null check (visitor_hash ~ '^[a-f0-9]{64}$'),
  shown_at timestamptz not null default now()
);
create index if not exists ika_campaign_visitor_impressions_frequency_idx
  on ika_campaign_visitor_impressions(campaign_id, visitor_hash, shown_at desc);
create index if not exists ika_campaign_visitor_impressions_cleanup_idx
  on ika_campaign_visitor_impressions(shown_at);
