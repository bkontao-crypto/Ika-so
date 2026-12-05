-- Suivi individuel des envois newsletter : reprise des refus explicites sans renvoyer les messages déjà confirmés.
-- Les états SENDING/UNKNOWN sont volontairement exclus des relances automatiques : le fournisseur a pu accepter le message.
create table if not exists ika_newsletter_deliveries (
  newsletter_id text not null references ika_newsletters(id) on delete cascade,
  user_id text not null references ika_users(id) on delete cascade,
  status text not null default 'SENDING'
    check (status in ('SENDING', 'SENT', 'FAILED', 'UNKNOWN')),
  attempts integer not null default 0 check (attempts >= 0),
  last_error text,
  sent_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (newsletter_id, user_id)
);
create index if not exists ika_newsletter_deliveries_status_idx
  on ika_newsletter_deliveries (newsletter_id, status);
