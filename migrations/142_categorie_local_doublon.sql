-- « Local commercial » existait en double : codes 'Local' (migration 035) et 'Local commercial' (052).
-- On retire l'ancienne ligne ; aucune annonce ne référence ce code (elles portent le libellé).
-- Retour arrière : scripts/rollback/142_categorie_local_doublon_down.sql
delete from ika_categories
 where code = 'Local'
   and exists (select 1 from ika_categories where code = 'Local commercial');
