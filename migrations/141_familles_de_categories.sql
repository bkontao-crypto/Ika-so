-- Famille de chaque catégorie (champs exigés à la publication), modifiable dans l'Owner Control.
-- Retour arrière : scripts/rollback/141_familles_de_categories_down.sql
alter table ika_categories add column if not exists family text
  check (family in ('LAND', 'DWELLING', 'PROFESSIONAL'));
update ika_categories set family = case
  when label in ('Terrain', 'Propriété agricole') then 'LAND'
  when label in ('Maison', 'Appartement', 'Studio', 'Villa', 'Chambre', 'Résidence') then 'DWELLING'
  else 'PROFESSIONAL' end
where family is null;
