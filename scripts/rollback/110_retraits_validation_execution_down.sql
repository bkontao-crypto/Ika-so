-- Retour arrière de la migration 110. À lancer AVANT celui de la 109 (ordre du plus récent au plus ancien).
-- ATTENTION : retire les colonnes de validation et d'exécution des demandes de retrait (approbations, référence de transaction, frais) et
-- les colonnes de lien du journal financier. Les exporter avant :
--   \copy (select id, reference, status, approved_by, approved_at, second_required, second_approved_by, second_approved_at, payment_reference, fee, paid_by, paid_at, failed_by, failed_at, decision_note from ika_payout_requests) to 'retraits_validation.csv' csv header
--   \copy (select id, reference, entry_type, amount, currency, beneficiary, provider, provider_ref, author, reverses_id, payout_request_id, payout_seq from ika_financial_entries where payout_request_id is not null) to 'journal_retraits.csv' csv header
-- Refus volontaire : le script échoue s'il reste une écriture du journal liée à une demande (versement, reprise ou frais) : le journal est en
-- ajout seul, ces écritures resteraient sans lien vers leur demande. Exporter puis décider d'abord. Il échoue aussi s'il reste une demande
-- payée ou échouée après paiement (une trace financière) ; une demande APPROVED perd seulement ses approbations (à refaire).
-- Retirer d'abord le code (server/services/payouts.js et server/routes/economy-payouts.js) ou revenir à la version précédente du site.
-- Le réglage « payout_manual » de ika_superadmin_settings est supprimé (sans effet sans le code).
begin;
do $$
begin
  if exists (select 1 from ika_financial_entries where payout_request_id is not null) then
    raise exception 'Retour arrière 110 refusé : des écritures du journal sont liées à des demandes de retrait (exporter et décider d''abord).';
  end if;
  if exists (select 1 from ika_payout_requests where status in ('PAID', 'FAILED') and paid_at is not null) then
    raise exception 'Retour arrière 110 refusé : des demandes de retrait ont été payées (exporter et décider d''abord).';
  end if;
end $$;
drop index if exists ika_financial_entries_payout_idx;
alter table ika_financial_entries drop constraint if exists ika_financial_entries_payout_sign;
alter table ika_financial_entries drop constraint if exists ika_financial_entries_payout_kind;
alter table ika_financial_entries drop constraint if exists ika_financial_entries_payout_pair;
alter table ika_financial_entries drop column if exists payout_seq;
alter table ika_financial_entries drop column if exists payout_request_id;
drop index if exists ika_payout_requests_reference_idx;
alter table ika_payout_requests drop constraint if exists ika_payout_requests_paid;
alter table ika_payout_requests drop constraint if exists ika_payout_requests_two_people;
alter table ika_payout_requests drop constraint if exists ika_payout_requests_reference_len;
alter table ika_payout_requests drop constraint if exists ika_payout_requests_fee_sign;
alter table ika_payout_requests drop constraint if exists ika_payout_requests_note_len;
alter table ika_payout_requests drop column if exists failed_at;
alter table ika_payout_requests drop column if exists failed_by;
alter table ika_payout_requests drop column if exists paid_at;
alter table ika_payout_requests drop column if exists paid_by;
alter table ika_payout_requests drop column if exists fee;
alter table ika_payout_requests drop column if exists payment_reference;
alter table ika_payout_requests drop column if exists decision_note;
alter table ika_payout_requests drop column if exists second_approved_at;
alter table ika_payout_requests drop column if exists second_approved_by;
alter table ika_payout_requests drop column if exists approved_at;
alter table ika_payout_requests drop column if exists approved_by;
alter table ika_payout_requests drop column if exists second_required;
delete from ika_superadmin_settings where key = 'payout_manual';
delete from _migrations where name = '110_retraits_validation_execution.sql';
commit;
