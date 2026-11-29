-- Retour arrière de la migration 105. ATTENTION : supprime les contestations des apporteurs (les exporter avant).
-- À lancer AVANT les retours arrière 104 et suivants.
begin;
drop table if exists ika_referral_disputes;
delete from _migrations where name = '105_apporteurs_contestations.sql';
commit;
