-- Retour arrière de la migration 098. ATTENTION : supprime la configuration de monétisation et le catalogue commercial
-- (les exporter avant), ainsi que les permissions « economie.* » accordées individuellement.
-- Le code (server/lib/permissions.js, server/services/monetization.js) doit être rétabli à la version précédente.
begin;
drop table if exists ika_commercial_products;
drop table if exists ika_monetization_country_rules;
drop table if exists ika_monetization_account_rules;
drop table if exists ika_monetization_modules;
delete from ika_permissions where code like 'economie.%'; -- cascade : ika_role_permissions et ika_user_permissions
delete from ika_superadmin_settings where key = 'monetization';
delete from _migrations where name = '098_monetisation_configuration.sql';
commit;
