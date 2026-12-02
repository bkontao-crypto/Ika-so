-- Retour arrière de la migration 114. À lancer AVANT ceux des migrations plus anciennes (ordre du plus récent au plus ancien).
-- REFUSE volontairement s'il existe des comptes sans e-mail : l'e-mail redeviendrait obligatoire et ces comptes n'auraient plus d'identité.
-- Dans ce cas, leur faire ajouter un e-mail ou les traiter avant (export : \copy (select id, username from ika_users where email is null) to 'comptes_sans_email.csv' csv header).
-- ATTENTION : la colonne username est supprimée avec ses valeurs. Les exporter avant si les @identifiants comptent :
--   \copy (select id, username from ika_users where username is not null) to 'identifiants.csv' csv header
-- Retirer d'abord le code de connexion par @identifiant et par numéro (ou revenir à la version précédente du site).
begin;
do $$
begin
  if exists (select 1 from ika_users where email is null) then
    raise exception 'Retour arrière 114 refusé : des comptes n''ont pas d''e-mail. Leur ajouter un e-mail ou les traiter d''abord.';
  end if;
end $$;
drop index if exists ika_users_username_idx;
alter table ika_users drop constraint if exists ika_users_has_identifier;
alter table ika_users drop constraint if exists ika_users_username_format;
alter table ika_users drop column if exists username;
alter table ika_users alter column email set not null;
delete from _migrations where name = '114_connexion_identifiant.sql';
commit;
