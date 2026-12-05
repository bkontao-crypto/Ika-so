-- Retour arrière de la migration 124 : retire uniquement le garde-fou, aucune invitation n'est supprimée.
begin;
drop trigger if exists ika_team_cap_guard on ika_team_links;
drop function if exists ika_team_cap_guard();
delete from _migrations where name = '124_plafond_delegations_premium.sql';
commit;
