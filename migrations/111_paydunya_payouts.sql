-- TASK-014 étape 4 : stockage durable et idempotent des déboursements PayDunya.
-- Migration ADDITIVE : aucune demande existante modifiée ; aucune clé ou transaction fournisseur créée.
-- Les statuts CREATED/PENDING/UNKNOWN ne signifient jamais que le bénéficiaire a été payé.
-- Retour arrière : scripts/rollback/111_paydunya_payouts_down.sql (uniquement sans tentative fournisseur en cours).
alter table ika_payout_requests add column if not exists provider_name text;
alter table ika_payout_requests add column if not exists provider_invoice_token text;
alter table ika_payout_requests add column if not exists provider_status text;
alter table ika_payout_requests add column if not exists provider_transaction_id text;
alter table ika_payout_requests add column if not exists provider_reference text;
alter table ika_payout_requests add column if not exists provider_fee bigint not null default 0;
alter table ika_payout_requests add column if not exists provider_started_at timestamptz;
alter table ika_payout_requests add column if not exists provider_submitted_at timestamptz;
alter table ika_payout_requests add column if not exists provider_checked_at timestamptz;
alter table ika_payout_requests add column if not exists provider_last_error text not null default '';

alter table ika_payout_requests drop constraint if exists ika_payout_requests_provider_name;
alter table ika_payout_requests add constraint ika_payout_requests_provider_name
  check (provider_name is null or provider_name = 'paydunya');
alter table ika_payout_requests drop constraint if exists ika_payout_requests_provider_status;
alter table ika_payout_requests add constraint ika_payout_requests_provider_status
  check (provider_status is null or provider_status in ('CREATED', 'PENDING', 'SUCCESS', 'FAILED', 'UNKNOWN'));
alter table ika_payout_requests drop constraint if exists ika_payout_requests_provider_fee;
alter table ika_payout_requests add constraint ika_payout_requests_provider_fee check (provider_fee >= 0);
alter table ika_payout_requests drop constraint if exists ika_payout_requests_provider_token_pair;
alter table ika_payout_requests add constraint ika_payout_requests_provider_token_pair
  check (provider_invoice_token is null or provider_name is not null);

create unique index if not exists ika_payout_requests_provider_token_idx
  on ika_payout_requests (provider_name, provider_invoice_token) where provider_invoice_token is not null;
create unique index if not exists ika_payout_requests_provider_tx_idx
  on ika_payout_requests (provider_name, provider_transaction_id) where provider_transaction_id is not null;

-- L'interrupteur n'est volontairement PAS créé : absent = désactivé.
