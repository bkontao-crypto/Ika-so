-- Retour arrière 146 : les annonces « à corriger » ou « suspendues » deviennent « refusées » (elles restent hors ligne).
begin;
update ika_listings set status = 'REJECTED', published_at = null where status in ('CORRECTION', 'SUSPENDED');
alter table ika_listings drop constraint if exists ika_listings_status_check;
alter table ika_listings add constraint ika_listings_status_check check (status in ('DRAFT', 'PENDING', 'SCHEDULED', 'PUBLISHED', 'REJECTED', 'EXPIRED', 'SOLD', 'RENTED', 'ARCHIVED'));
delete from _migrations where name = '146_statuts_moderation.sql';
commit;
