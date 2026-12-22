-- Retour arrière 140. Échoue sans rien changer si des annonces utilisent une nouvelle catégorie : les reclasser d'abord.
begin;
alter table ika_listings drop constraint if exists ika_listings_category_check;
alter table ika_listings add constraint ika_listings_category_check
  check (category in ('Terrain', 'Maison', 'Appartement', 'Studio', 'Local commercial', 'Bureau'));
delete from ika_categories where code in ('Villa', 'Chambre', 'Immeuble', 'Magasin', 'Entrepôt', 'Hôtel', 'Résidence', 'Propriété agricole', 'Autre');
delete from _migrations where name = '140_categories_de_biens.sql';
commit;
