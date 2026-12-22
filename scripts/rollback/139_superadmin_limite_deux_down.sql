-- Retour arrière 139 : retire la protection, sans toucher aux données.
begin;
drop trigger if exists ika_profiles_superadmin_limite on ika_profiles;
drop function if exists ika_superadmin_emplacement_requis();
delete from _migrations where name = '139_superadmin_limite_deux.sql';
commit;
