-- Retour arrière de la migration 109. À lancer AVANT celui de la 108 (ordre du plus récent au plus ancien).
-- ATTENTION : supprime les demandes de retrait, les moyens de paiement des apporteurs et leur historique. Les exporter avant :
--   \copy ika_payout_requests to 'demandes_retrait.csv' csv header
--   \copy ika_payout_methods to 'moyens_paiement_retrait.csv' csv header
--   \copy ika_payout_events to 'historique_retraits.csv' csv header
-- Refus volontaire : le script échoue s'il reste une demande ouverte (REQUESTED ou APPROVED) ou déjà payée (PAID) : les clôturer ou les
-- exporter et décider d'abord (une demande payée est une trace financière).
-- Retirer d'abord le code (server/services/payouts.js, server/routes/economy-payouts.js) ou revenir à la version précédente du site.
-- Les réglages « payouts » et « payout_limits » de ika_superadmin_settings sont supprimés (sans effet sans le code).
begin;
do $$
begin
  if exists (select 1 from ika_payout_requests where status in ('REQUESTED', 'APPROVED', 'PAID')) then
    raise exception 'Retour arrière 109 refusé : des demandes de retrait sont ouvertes ou payées (exporter et décider d''abord).';
  end if;
end $$;
drop trigger if exists ika_payout_events_no_truncate on ika_payout_events;
drop trigger if exists ika_payout_events_no_change on ika_payout_events;
drop function if exists ika_payout_events_guard();
drop table if exists ika_payout_events;
drop table if exists ika_payout_requests;
drop sequence if exists ika_payout_request_seq;
drop table if exists ika_payout_methods;
delete from ika_superadmin_settings where key in ('payouts', 'payout_limits');
delete from _migrations where name = '109_demandes_retrait.sql';
commit;
