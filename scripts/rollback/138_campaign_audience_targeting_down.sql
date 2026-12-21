-- Retour arrière de 138_campaign_audience_targeting.
-- Les historiques de fréquence sont supprimés ; les campagnes et commandes restent intactes.
drop table if exists ika_campaign_visitor_impressions;
alter table ika_campaigns drop column if exists sponsored_commune;
alter table ika_campaigns drop column if exists sponsored_country;
