-- Retour arrière 142 : rétablit l'ancienne ligne 'Local'.
begin;
insert into ika_categories (code, label, family) values ('Local', 'Local commercial', 'PROFESSIONAL')
on conflict (code) do nothing;
delete from _migrations where name = '142_categorie_local_doublon.sql';
commit;
