-- Retour arrière 141 : le code revient au classement d'origine. Les choix personnalisés sont perdus.
begin;
alter table ika_categories drop column if exists family;
delete from _migrations where name = '141_familles_de_categories.sql';
commit;
