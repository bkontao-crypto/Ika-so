-- Présence et saisie dans la messagerie : une ligne par compte, écrite par de vrais événements.
-- Retour arrière : scripts/rollback/145_presence_messagerie_down.sql
create table if not exists ika_presence (
  user_id text primary key references ika_users(id) on delete cascade,
  last_seen_at timestamptz not null default now(),
  typing_thread_id text,
  typing_until timestamptz
);
alter table ika_presence enable row level security;
