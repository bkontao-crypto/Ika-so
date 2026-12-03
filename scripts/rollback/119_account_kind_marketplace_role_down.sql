-- Retour arrière TASK-019 migration 119.
-- Les deux champs déclaratifs seront perdus ; account_type et display_role historiques restent inchangés.
begin;
alter table ika_profiles drop constraint if exists ika_profiles_marketplace_role_kind_check;
alter table ika_profiles drop column if exists marketplace_role;
alter table ika_profiles drop column if exists account_kind;
delete from _migrations where name = '119_account_kind_marketplace_role.sql';
commit;
