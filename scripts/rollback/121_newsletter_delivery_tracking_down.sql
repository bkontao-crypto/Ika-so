-- Retour arrière de 121_newsletter_delivery_tracking.sql.
-- ATTENTION : supprime l'historique individuel de livraison et les informations de tentative.
begin;
drop table if exists ika_newsletter_deliveries;
delete from _migrations where name = '121_newsletter_delivery_tracking.sql';
commit;
