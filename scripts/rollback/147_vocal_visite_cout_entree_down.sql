-- Retour arrière de la migration 147. ATTENTION : efface les messages vocaux, les visites sur place et les coûts d'entrée saisis.
begin;
drop table if exists ika_inspection_photos;
drop table if exists ika_listing_inspections;
drop table if exists ika_message_voices;
alter table ika_listings drop column if exists deposit_months;
alter table ika_listings drop column if exists advance_months;
alter table ika_listings drop column if exists agency_fee;
delete from _migrations where name = '147_vocal_visite_cout_entree.sql';
commit;
