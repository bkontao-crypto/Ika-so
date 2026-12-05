-- TASK-030 : outbox durable et quotas externes partagés entre toutes les instances.
-- Aucune préférence/consentement n'est activé par cette migration. Les canaux restent soumis au notifier existant.
create table if not exists ika_notification_outbox (
  id text primary key,
  notification_id text not null,
  user_id text not null references ika_users(id) on delete cascade,
  channel text not null check (channel in ('EMAIL', 'SMS', 'WHATSAPP')),
  kind text not null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'PENDING'
    check (status in ('PENDING', 'PROCESSING', 'SENT', 'SKIPPED', 'DEAD')),
  attempts integer not null default 0 check (attempts >= 0),
  available_at timestamptz not null default now(),
  locked_at timestamptz,
  locked_until timestamptz,
  locked_by text,
  last_error_code text,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  unique (notification_id, channel)
);
create index if not exists ika_notification_outbox_due_idx
  on ika_notification_outbox(status, available_at, created_at)
  where status = 'PENDING';
create index if not exists ika_notification_outbox_lease_idx
  on ika_notification_outbox(locked_until)
  where status = 'PROCESSING';
create index if not exists ika_notification_outbox_user_idx
  on ika_notification_outbox(user_id, created_at desc);

-- Fenêtres UTC partagées : 1 e-mail / heure / type / utilisateur ; 5 SMS / jour / utilisateur.
-- Une réservation échouée est libérée ; un processus tué conserve le quota par prudence jusqu'à la fin de la fenêtre.
create table if not exists ika_notification_rate_limits (
  user_id text not null references ika_users(id) on delete cascade,
  channel text not null check (channel in ('EMAIL', 'SMS')),
  quota_key text not null,
  window_start timestamptz not null,
  used integer not null default 0 check (used >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, channel, quota_key, window_start)
);
create index if not exists ika_notification_rate_limits_window_idx
  on ika_notification_rate_limits(window_start);
