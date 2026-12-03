-- Retour arrière de la migration 118 : la colonne account_type est supprimée (le type des comptes est perdu ; display_role et les demandes restent).
-- À lancer après sauvegarde : psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f scripts/rollback/118_type_compte_down.sql
begin;
alter table ika_profiles drop column if exists account_type;
delete from _migrations where name = '118_type_compte.sql';
commit;
