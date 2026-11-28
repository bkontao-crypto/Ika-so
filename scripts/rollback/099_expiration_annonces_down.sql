-- Retour arrière de la migration 099 (durée de publication, expiration et archivage automatiques).
-- ATTENTION : l'historique (ika_listing_events), les avertissements (ika_expiry_warnings), les dates de début, d'expiration constatée
-- et d'archivage, ainsi que le réglage « listing_expiry », sont perdus (les exporter avant si besoin). Aucune annonce n'est supprimée.
-- Les annonces « Programmées » repassent en attente de modération. Celles déjà passées en EXPIRED ou ARCHIVED gardent ce statut.
-- Le code (server/services/listing-expiry.js et ses écrans) doit être rétabli à la version précédente.
begin;
update ika_listings set status = 'PENDING' where status = 'SCHEDULED';
alter table ika_listings drop constraint if exists ika_listings_status_check;
alter table ika_listings add constraint ika_listings_status_check check (status in ('DRAFT', 'PENDING', 'PUBLISHED', 'REJECTED', 'EXPIRED', 'SOLD', 'RENTED', 'ARCHIVED'));
drop table if exists ika_expiry_warnings;
drop table if exists ika_listing_events;
drop index if exists ika_listings_expiry_idx, ika_listings_starts_idx, ika_listings_archive_idx;
alter table ika_listings drop constraint if exists ika_listings_archived_mode_check;
alter table ika_listings drop column if exists starts_at, drop column if exists expired_at, drop column if exists archived_at, drop column if exists archived_mode;
delete from ika_superadmin_settings where key = 'listing_expiry';
delete from _migrations where name = '099_expiration_annonces.sql';
commit;
