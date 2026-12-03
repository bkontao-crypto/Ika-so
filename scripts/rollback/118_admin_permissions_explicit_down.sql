-- Retour arrière de 118_admin_permissions_explicit.sql.
-- Restaure les permissions ADMIN héritées avant l'application de l'Option A.
begin;
insert into ika_role_permissions (role, permission_code)
select 'ADMIN', p.code
  from ika_permissions p
 where p.code in (
   'trust.agency_badge',
   'trust.badge_remove',
   'trust.blacklist',
   'account.ban',
   'audit.read',
   'analytics.read',
   'contenu.gerer'
 )
on conflict do nothing;
delete from _migrations where name = '118_admin_permissions_explicit.sql';
commit;
