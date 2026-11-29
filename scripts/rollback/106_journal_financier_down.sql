-- Retour arrière de la migration 106. ATTENTION : supprime le journal financier (l'exporter avant). Les paiements restent intacts ;
-- le journal des paiements confirmés est reconstruit si la migration est rejouée, pas les écritures manuelles.
-- ORDRE : à lancer AVANT les retours arrière de 101 et 100 (le déclencheur lit ika_payments.currency et order_id).
begin;
drop trigger if exists ika_financial_payment on ika_payments;
drop function if exists ika_financial_on_payment();
drop function if exists ika_financial_record_payment(ika_payments, text);
drop table if exists ika_financial_entries;
drop function if exists ika_financial_entries_guard();
drop sequence if exists ika_financial_entry_seq;
delete from _migrations where name = '106_journal_financier.sql';
commit;
