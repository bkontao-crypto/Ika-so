-- Option A : aucun droit administratif sensible n'est implicite pour le rôle ADMIN.
-- Les permissions ci-dessous restent accordables individuellement par SUPERADMIN,
-- après validation du dossier et du module concerné. Les droits financiers non délégables
-- sont déjà verrouillés par la migration 117 et ne sont pas modifiés ici.
delete from ika_role_permissions
 where role = 'ADMIN'
   and permission_code in (
     'trust.agency_badge',
     'trust.badge_remove',
     'trust.blacklist',
     'account.ban',
     'audit.read',
     'analytics.read',
     'contenu.gerer'
   );
