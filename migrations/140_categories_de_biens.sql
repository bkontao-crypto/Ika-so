-- Les 15 catégories de l'ordonnance. Additive : aucune annonce modifiée.
-- Retour arrière : scripts/rollback/140_categories_de_biens_down.sql
alter table ika_listings drop constraint if exists ika_listings_category_check;
alter table ika_listings add constraint ika_listings_category_check
  check (category in ('Terrain', 'Maison', 'Appartement', 'Studio', 'Local commercial', 'Bureau', 'Villa', 'Chambre', 'Immeuble', 'Magasin', 'Entrepôt', 'Hôtel', 'Résidence', 'Propriété agricole', 'Autre'));

insert into ika_categories (code, label) values
  ('Villa', 'Villa'),
  ('Chambre', 'Chambre'),
  ('Immeuble', 'Immeuble'),
  ('Magasin', 'Magasin'),
  ('Entrepôt', 'Entrepôt'),
  ('Hôtel', 'Hôtel'),
  ('Résidence', 'Résidence'),
  ('Propriété agricole', 'Propriété agricole'),
  ('Autre', 'Autre')
on conflict (code) do nothing;
