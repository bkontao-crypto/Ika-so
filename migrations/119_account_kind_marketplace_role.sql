-- TASK-019 : séparation du type de compte (personnel/professionnel) et du rôle métier déclaré.
-- Les valeurs historiques account_type (CLIENT/OWNER/AGENCY) restent intactes : elles pilotent les catégories commerciales.
-- Ces nouveaux champs sont déclaratifs et ne confèrent aucun droit de publication ni permission staff.
alter table ika_profiles
  add column if not exists account_kind text not null default 'INDIVIDUAL'
    check (account_kind in ('INDIVIDUAL', 'PROFESSIONAL')),
  add column if not exists marketplace_role text not null default 'BUYER'
    check (marketplace_role in ('BUYER', 'TENANT', 'OWNER', 'AGENCY', 'AGENT', 'BROKER'));

-- Reprise prudente : seuls les comptes déjà classés AGENCY par la migration 118 deviennent professionnels/agences.
-- Les autres comptes conservent une identité personnelle et un rôle de recherche par défaut.
update ika_profiles
   set account_kind = case when account_type = 'AGENCY' then 'PROFESSIONAL' else 'INDIVIDUAL' end,
       marketplace_role = case when account_type = 'AGENCY' then 'AGENCY'
                               when account_type = 'OWNER' then 'OWNER'
                               else 'BUYER' end;

alter table ika_profiles
  add constraint ika_profiles_marketplace_role_kind_check
  check (
    (account_kind = 'INDIVIDUAL' and marketplace_role in ('BUYER', 'TENANT', 'OWNER'))
    or
    (account_kind = 'PROFESSIONAL' and marketplace_role in ('AGENCY', 'AGENT', 'BROKER'))
  );
