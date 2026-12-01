-- Retour arrière de la migration 111. À lancer avant le retour arrière de la 110.
-- Refus si un déboursement PayDunya a été démarré : les identifiants sont nécessaires à la réconciliation.
begin;
do $$
begin
  if exists (select 1 from ika_payout_requests where provider_invoice_token is not null or provider_status in ('CREATED','PENDING','SUCCESS','UNKNOWN')) then
    raise exception 'Retour arrière 111 refusé : des opérations PayDunya existent ou sont à réconcilier.';
  end if;
end $$;
drop index if exists ika_payout_requests_provider_tx_idx;
drop index if exists ika_payout_requests_provider_token_idx;
alter table ika_payout_requests drop constraint if exists ika_payout_requests_provider_token_pair;
alter table ika_payout_requests drop constraint if exists ika_payout_requests_provider_fee;
alter table ika_payout_requests drop constraint if exists ika_payout_requests_provider_status;
alter table ika_payout_requests drop constraint if exists ika_payout_requests_provider_name;
alter table ika_payout_requests drop column if exists provider_last_error;
alter table ika_payout_requests drop column if exists provider_checked_at;
alter table ika_payout_requests drop column if exists provider_submitted_at;
alter table ika_payout_requests drop column if exists provider_started_at;
alter table ika_payout_requests drop column if exists provider_fee;
alter table ika_payout_requests drop column if exists provider_reference;
alter table ika_payout_requests drop column if exists provider_transaction_id;
alter table ika_payout_requests drop column if exists provider_status;
alter table ika_payout_requests drop column if exists provider_invoice_token;
alter table ika_payout_requests drop column if exists provider_name;
delete from _migrations where name = '111_paydunya_payouts.sql';
commit;
