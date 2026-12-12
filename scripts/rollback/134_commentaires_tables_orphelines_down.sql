-- Retour arrière de 134_commentaires_tables_orphelines.sql.
-- La migration ne fait qu'ajouter des commentaires : le retour les efface, sans toucher aux données.
begin;
comment on table ika_visit_sessions is null;
comment on table stored_files is null;
comment on table ika_role_permissions is null;
delete from _migrations where name = '134_commentaires_tables_orphelines.sql';
commit;
