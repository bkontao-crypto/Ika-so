-- Retour arrière 147 : supprime les événements de performance ajoutés par cette migration.
-- ATTENTION : les clics et contacts sortants enregistrés depuis son application seront supprimés.
begin;
drop index if exists ika_campaign_events_campaign_visitor_idx;
drop index if exists ika_campaign_events_campaign_type_time_idx;
drop index if exists ika_campaign_events_campaign_time_idx;
drop table if exists ika_campaign_events;
alter table if exists ika_campaign_visitor_impressions drop column if exists neighborhood;
alter table if exists ika_campaign_visitor_impressions drop column if exists commune;
alter table if exists ika_campaign_visitor_impressions drop column if exists city;
alter table if exists ika_campaign_visitor_impressions drop column if exists country;
delete from _migrations where name = '147_campaign_events.sql';
commit;
