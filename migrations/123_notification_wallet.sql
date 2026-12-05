-- Portefeuille prépayé des notifications externes (email, SMS, WhatsApp).
-- Prix désactivés par défaut : aucune facturation avant configuration explicite du Superadmin.
-- Le solde est en FCFA (XOF). Les notifications internes et de sécurité ne passent pas par ce portefeuille.
alter table ika_payments add column if not exists notification_credit_xof bigint;

alter table ika_payments drop constraint if exists ika_payments_kind_check;
alter table ika_payments add constraint ika_payments_kind_check
  check (kind in ('BOOST', 'PREMIUM', 'ORDER', 'NOTIFICATION_CREDIT'));
alter table ika_payments drop constraint if exists ika_payments_order_shape_check;
alter table ika_payments add constraint ika_payments_order_shape_check
  check (
    (kind = 'ORDER' and order_id is not null)
    or (kind = 'NOTIFICATION_CREDIT' and notification_credit_xof is not null and notification_credit_xof = amount_xof)
    or (kind not in ('ORDER', 'NOTIFICATION_CREDIT') and offer_code is not null)
  );

create table if not exists ika_notification_wallets (
  user_id text primary key references ika_users(id) on delete cascade,
  balance_xof bigint not null default 0 check (balance_xof >= 0),
  reserved_xof bigint not null default 0 check (reserved_xof >= 0 and reserved_xof <= balance_xof),
  updated_at timestamptz not null default now()
);

create table if not exists ika_notification_prices (
  channel text primary key check (channel in ('EMAIL', 'SMS', 'WHATSAPP')),
  price_xof bigint not null default 0 check (price_xof >= 0 and price_xof <= 100000),
  enabled boolean not null default false,
  updated_by text references ika_users(id) on delete set null,
  updated_at timestamptz not null default now()
);
insert into ika_notification_prices(channel, price_xof, enabled) values
  ('EMAIL', 0, false), ('SMS', 0, false), ('WHATSAPP', 0, false)
on conflict (channel) do nothing;

create table if not exists ika_notification_wallet_ledger (
  id text primary key,
  user_id text not null references ika_users(id) on delete cascade,
  entry_type text not null check (entry_type in ('TOPUP', 'DEBIT', 'REFUND', 'MANUAL_CREDIT')),
  amount_xof bigint not null check (amount_xof <> 0),
  channel text check (channel is null or channel in ('EMAIL', 'SMS', 'WHATSAPP')),
  reference text not null unique,
  description text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists ika_notification_wallet_ledger_user_idx
  on ika_notification_wallet_ledger(user_id, created_at desc);

create table if not exists ika_notification_reservations (
  id text primary key,
  user_id text not null references ika_users(id) on delete cascade,
  channel text not null check (channel in ('EMAIL', 'SMS', 'WHATSAPP')),
  price_xof bigint not null check (price_xof > 0),
  status text not null default 'RESERVED' check (status in ('RESERVED', 'SENT', 'RELEASED')),
  created_at timestamptz not null default now(),
  settled_at timestamptz
);
create index if not exists ika_notification_reservations_user_idx
  on ika_notification_reservations(user_id, created_at desc);

create or replace function ika_notification_ledger_guard() returns trigger language plpgsql as $$
begin
  raise exception 'Le journal du portefeuille notifications est en ajout seul (opération % refusée)', tg_op;
end $$;
drop trigger if exists ika_notification_ledger_no_change on ika_notification_wallet_ledger;
create trigger ika_notification_ledger_no_change before update or delete on ika_notification_wallet_ledger
  for each row execute function ika_notification_ledger_guard();
drop trigger if exists ika_notification_ledger_no_truncate on ika_notification_wallet_ledger;
create trigger ika_notification_ledger_no_truncate before truncate on ika_notification_wallet_ledger
  for each statement execute function ika_notification_ledger_guard();
