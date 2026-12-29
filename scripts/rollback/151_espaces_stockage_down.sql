-- Retour arrière 151 : les espaces de stockage sont VOLONTAIREMENT conservés, car ils peuvent contenir des fichiers.
-- Un espace vide se supprime à la main dans le tableau de bord Supabase (Storage).
begin;
delete from _migrations where name = '151_espaces_stockage.sql';
commit;
