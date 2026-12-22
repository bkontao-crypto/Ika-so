-- Retour arrière de 138_campaign_audience_targeting.
-- Les historiques de fréquence sont supprimés ; les campagnes et commandes restent intactes.
begin;

drop table if exists ika_campaign_visitor_impressions;
alter table ika_campaigns drop column if exists sponsored_commune;
alter table ika_campaigns drop column if exists sponsored_country;

delete from _migrations where name = '138_campaign_audience_targeting.sql';

commit;
