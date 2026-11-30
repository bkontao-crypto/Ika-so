-- Retour arrière de la migration 108. À lancer AVANT celui de la 107 (ordre du plus récent au plus ancien).
-- ATTENTION : les écritures déjà produites pour des commissions d'apporteurs (origine « REFERRAL ») RESTENT dans le journal (ajout seul),
-- mais perdent leur lien vers la commission (colonnes referral_commission_id et referral_seq supprimées). Les exporter avant si ce lien compte :
--   \copy (select * from ika_financial_entries where referral_commission_id is not null) to 'ecritures_apporteurs.csv' csv header
-- Retirer d'abord le code de server/services/referral-journal.js (ou revenir à la version précédente du site).
-- Le réglage « referral_journal » de ika_superadmin_settings, s'il existe, est laissé en place (sans effet sans le code).
begin;
drop index if exists ika_financial_entries_referral_idx;
alter table ika_financial_entries drop constraint if exists ika_financial_entries_referral_sign;
alter table ika_financial_entries drop constraint if exists ika_financial_entries_referral_kind;
alter table ika_financial_entries drop constraint if exists ika_financial_entries_referral_pair;
alter table ika_financial_entries drop column if exists referral_seq;
alter table ika_financial_entries drop column if exists referral_commission_id;
delete from _migrations where name = '108_commissions_apporteurs_journal.sql';
commit;
