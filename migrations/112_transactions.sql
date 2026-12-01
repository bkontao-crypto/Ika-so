-- TASK-015 : dossiers de transactions LOCATION / VENTE.
-- Migration additive uniquement. Aucun calcul, dette, échéance, paiement ou mouvement financier de commission.
-- Le taux et le montant restent NULL ; la commission reste PENDING et non exigible.
-- Justificatifs privés : stockés dans stored_files, servis uniquement par une route authentifiée.
create table if not exists ika_transactions (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('LOCATION','VENTE')),
  listing_id text not null references ika_listings(id) on delete restrict,
  owner_id text not null references ika_users(id) on delete restrict,
  counterparty_id text not null references ika_users(id) on delete restrict,
  created_by text not null references ika_users(id) on delete restrict,
  declared_amount bigint not null check (declared_amount > 0),
  currency char(3) not null check (currency ~ '^[A-Z]{3}$'),
  concluded_at date,
  status text not null default 'DECLARED'
    check (status in ('DECLARED','UNDER_REVIEW','AWAITING_DOCUMENT','VALIDATED','DISPUTED','CANCELLED')),
  owner_confirmed_at timestamptz,
  counterparty_confirmed_at timestamptz,
  contract_reference text,
  commission_status text not null default 'PENDING' check (commission_status = 'PENDING'),
  commission_payer text not null default 'OWNER_OR_AGENCY' check (commission_payer = 'OWNER_OR_AGENCY'),
  commission_beneficiary text not null default 'IKA_SO' check (commission_beneficiary = 'IKA_SO'),
  commission_rate numeric(8,5),
  commission_amount bigint,
  commission_due boolean not null default false check (commission_due = false),
  commission_payable boolean not null default false check (commission_payable = false),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (owner_id <> counterparty_id),
  check (commission_rate is null and commission_amount is null)
);
create index if not exists ika_transactions_owner_idx on ika_transactions(owner_id, created_at desc);
create index if not exists ika_transactions_counterparty_idx on ika_transactions(counterparty_id, created_at desc);
create index if not exists ika_transactions_listing_idx on ika_transactions(listing_id, created_at desc);

create table if not exists ika_transaction_history (
  id bigserial primary key,
  transaction_id uuid not null references ika_transactions(id) on delete cascade,
  actor_id text not null references ika_users(id) on delete restrict,
  from_status text,
  to_status text not null check (to_status in ('DECLARED','UNDER_REVIEW','AWAITING_DOCUMENT','VALIDATED','DISPUTED','CANCELLED')),
  note text not null default '' check (char_length(note) <= 500),
  created_at timestamptz not null default now()
);
create index if not exists ika_transaction_history_transaction_idx
  on ika_transaction_history(transaction_id, created_at, id);

create table if not exists ika_transaction_proofs (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references ika_transactions(id) on delete cascade,
  file_id uuid not null unique references stored_files(id) on delete restrict,
  uploaded_by text not null references ika_users(id) on delete restrict,
  kind text not null check (kind in ('CONTRACT','RECEIPT','IDENTITY','OTHER')),
  original_name text not null default '' check (char_length(original_name) <= 160),
  created_at timestamptz not null default now()
);
create index if not exists ika_transaction_proofs_transaction_idx
  on ika_transaction_proofs(transaction_id, created_at, id);
