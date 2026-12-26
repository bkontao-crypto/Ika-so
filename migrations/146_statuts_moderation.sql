-- Statuts « À corriger » (CORRECTION) et « Suspendue » (SUSPENDED). Aucune annonce modifiée.
-- Retour arrière : scripts/rollback/146_statuts_moderation_down.sql
alter table ika_listings drop constraint if exists ika_listings_status_check;
alter table ika_listings add constraint ika_listings_status_check
  check (status in ('DRAFT', 'PENDING', 'SCHEDULED', 'PUBLISHED', 'REJECTED', 'EXPIRED', 'SOLD', 'RENTED', 'ARCHIVED', 'CORRECTION', 'SUSPENDED'));
