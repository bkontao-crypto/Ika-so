-- Retour arrière de la migration 104 (à exécuter AVANT celui de la 103). Refusé s'il existe des commissions validées :
-- elles doivent être exportées et conservées avant toute suppression.
begin;
do $$ begin
  if exists (select 1 from ika_referral_commissions where status = 'VALIDATED') then
    raise exception 'Des commissions validées existent : retour arrière refusé (exporter et décider d''abord).';
  end if;
end $$;
drop table if exists ika_referral_events;
drop table if exists ika_referral_disputes;
drop table if exists ika_referral_commissions;
drop table if exists ika_referral_attributions;
drop table if exists ika_referral_activities;
drop table if exists ika_referral_partners;
delete from ika_superadmin_settings where key = 'referral';
delete from _migrations where name = '104_apporteurs_affaires.sql';
commit;
