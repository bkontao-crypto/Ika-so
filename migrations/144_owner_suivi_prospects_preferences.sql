-- Migration additive — Owner Center : suivi des prospects (relance) et préférences d'affichage du personnel.
alter table ika_crm_pipeline add column if not exists follow_up_at date;
alter table ika_crm_pipeline add column if not exists user_id text references ika_users(id) on delete set null;
create unique index if not exists ika_crm_pipeline_user_idx on ika_crm_pipeline (user_id) where user_id is not null;
create index if not exists ika_crm_pipeline_follow_up_idx on ika_crm_pipeline (follow_up_at) where follow_up_at is not null;

create table if not exists ika_staff_preferences (
  user_id text primary key references ika_users(id) on delete cascade,
  prefs jsonb not null default '{}',
  updated_at timestamptz not null default now()
);
alter table ika_staff_preferences enable row level security;
