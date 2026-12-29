-- Messages vocaux, visites de vérification sur place et coût d'entrée d'une location. Additive : aucune ligne modifiée.
-- Retour arrière : scripts/rollback/147_vocal_visite_cout_entree_down.sql

create table if not exists ika_message_voices (
  message_id text primary key references ika_messages(id) on delete cascade,
  mime_type text not null check (mime_type in ('audio/webm', 'audio/ogg', 'audio/mp4')),
  duration_s integer not null check (duration_s between 1 and 120),
  content bytea not null check (octet_length(content) between 1 and 1048576)
);
alter table ika_message_voices enable row level security;

create table if not exists ika_listing_inspections (
  id text primary key,
  listing_id text not null references ika_listings(id) on delete cascade,
  requested_by text references ika_users(id) on delete set null,
  status text not null default 'REQUESTED' check (status in ('REQUESTED', 'SUBMITTED', 'APPROVED', 'REJECTED', 'REVOKED', 'CANCELLED')),
  inspector_id text references ika_users(id) on delete set null,
  report jsonb not null default '{}'::jsonb,
  visited_at timestamptz,
  decided_by text references ika_users(id) on delete set null,
  decided_at timestamptz,
  decision_note text,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists ika_listing_inspections_open_idx on ika_listing_inspections (listing_id) where status in ('REQUESTED', 'SUBMITTED');
create index if not exists ika_listing_inspections_listing_idx on ika_listing_inspections (listing_id, status);
alter table ika_listing_inspections enable row level security;

create table if not exists ika_inspection_photos (
  inspection_id text not null references ika_listing_inspections(id) on delete cascade,
  file_id uuid not null references stored_files(id) on delete cascade,
  position integer not null,
  primary key (inspection_id, file_id)
);
alter table ika_inspection_photos enable row level security;

alter table ika_listings add column if not exists deposit_months smallint check (deposit_months between 0 and 24);
alter table ika_listings add column if not exists advance_months smallint check (advance_months between 0 and 24);
alter table ika_listings add column if not exists agency_fee bigint check (agency_fee between 0 and 10000000000000);
