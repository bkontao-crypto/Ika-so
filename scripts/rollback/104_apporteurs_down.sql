-- Retour arrière de la migration 104. ATTENTION : supprime les partenaires apporteurs, leurs attributions, barèmes, commissions et historique (les exporter avant).
-- La page publique « Partenaires » (ika_partners) n'est pas concernée. Le code du programme (server/lib/referral-rules.js et services) doit être retiré ou rétabli.
-- À lancer AVANT les retours arrière 103, 102, 101 et suivants.
begin;
drop table if exists ika_referral_events;
drop table if exists ika_referral_commissions;
drop table if exists ika_referral_rates;
drop table if exists ika_referral_attributions;
drop table if exists ika_referral_partners;
delete from _migrations where name = '104_apporteurs.sql';
commit;
