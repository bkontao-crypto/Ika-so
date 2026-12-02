-- TASK-019 : nouvelle interface de connexion. Identifiant unique (@identifiant) et e-mail facultatif.
-- Migration ADDITIVE sur ika_users : la colonne email devient facultative (NULL permis), une colonne username est ajoutée (NULL pour tous
-- les comptes existants, qui continuent de se connecter par e-mail). Aucune donnée existante modifiée, aucune ligne insérée.
-- Unicité : e-mail déjà unique (migration 001, plusieurs NULL permis par PostgreSQL) ; @identifiant unique par un index sur la valeur
-- en minuscules. Format : 3 à 24 caractères parmi a-z, 0-9 et « _ » (le code normalise avant d'écrire ; la base refuse le reste).
-- Garde-fou : un compte doit toujours avoir au moins un identifiant de connexion (e-mail ou @identifiant). Le numéro de téléphone vit
-- dans ika_profiles et ne sert à se connecter que s'il est VÉRIFIÉ (règle du code, pas de cette migration).
-- Le code qui lit ika_users.email doit gérer NULL (voir AI_CONTROL/03_TASKS/TASK-019_INTERFACE_CONNEXION.md) : cette migration ne doit pas
-- être déployée sans lui. Rien n'est activé par elle.
-- Relançable sans effet (if not exists / drop constraint if exists).
-- Retour arrière : scripts/rollback/114_connexion_identifiant_down.sql (refuse s'il existe des comptes sans e-mail).

alter table ika_users alter column email drop not null;

alter table ika_users add column if not exists username text;

alter table ika_users drop constraint if exists ika_users_username_format;
alter table ika_users add constraint ika_users_username_format
  check (username is null or username ~ '^[a-z0-9_]{3,24}$');

alter table ika_users drop constraint if exists ika_users_has_identifier;
alter table ika_users add constraint ika_users_has_identifier
  check (email is not null or username is not null);

create unique index if not exists ika_users_username_idx on ika_users (username) where username is not null;
