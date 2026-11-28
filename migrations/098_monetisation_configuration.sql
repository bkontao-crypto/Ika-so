-- Système économique, Phase 1 (cahier d'ordonnance du 28/11/2026) : configuration du Monetization Manager et catalogue commercial.
-- Migration ADDITIVE : aucune table ni colonne existante modifiée. Relançable sans effet (if not exists / on conflict do nothing).
-- RÈGLE ABSOLUE : tout est créé DÉSACTIVÉ. Aucun module, aucune catégorie, aucun pays, aucun produit n'est actif après cette migration.
-- Une réexécution ne remet jamais à zéro un réglage déjà décidé (on conflict do nothing).
-- L'interrupteur général est le réglage « monetization » de ika_superadmin_settings : absent = désactivé (aucune ligne insérée ici).
-- Retour arrière : scripts/rollback/098_monetisation_configuration_down.sql

-- Niveau 2 : les douze modules.
create table if not exists ika_monetization_modules (
  code text primary key check (code ~ '^[A-Z_]{3,40}$'),
  label text not null check (char_length(label) between 2 and 80),
  description text not null default '' check (char_length(description) <= 300),
  sort integer not null default 0,
  enabled boolean not null default false,
  enabled_at timestamptz,
  updated_by text references ika_users (id) on delete set null,
  updated_at timestamptz not null default now()
);

insert into ika_monetization_modules (code, label, description, sort) values
  ('PUBLICATION', 'Publication payante des annonces', 'Formules de publication au-delà du parcours gratuit.', 1),
  ('SUBSCRIPTIONS', 'Abonnements professionnels', 'Abonnements des agences et achat en ligne du Premium existant.', 2),
  ('SPONSORED', 'Annonces sponsorisées', 'Mise en avant payante, dont l''achat en ligne de la mise à la une existante.', 3),
  ('RENTAL_COMMISSION', 'Commissions sur les locations', 'Commission sur une location conclue et validée.', 4),
  ('SALE_COMMISSION', 'Commissions sur les ventes', 'Commission sur une vente déclarée, vérifiée et validée.', 5),
  ('LEADS', 'Contacts qualifiés', 'Accès payant à des demandes immobilières, avec consentement.', 6),
  ('VERIFICATION', 'Vérification des biens et des propriétaires', 'Vérifications payantes.', 7),
  ('PAID_VISITS', 'Visites payantes', 'Organisation ou accompagnement de visites.', 8),
  ('ADVERTISING', 'Publicité commerciale', 'Bannières d''entreprises validées avant diffusion.', 9),
  ('PRO_SERVICES', 'Services professionnels', 'Photographie, vidéo, rédaction, estimation…', 10),
  ('REFERRAL', 'Programme des apporteurs d''affaires', 'Rémunération de résultats vérifiables, sans multiniveau.', 11),
  ('PROPERTY_MANAGEMENT', 'Gestion immobilière professionnelle', 'Gestion de biens, locataires, contrats (suivi déclaratif).', 12)
on conflict (code) do nothing;

-- Niveau 3 : catégories de comptes autorisées par module (une ligne par couple, toutes à false).
create table if not exists ika_monetization_account_rules (
  module_code text not null references ika_monetization_modules (code) on delete cascade,
  category text not null check (category in ('STANDARD', 'ADVERTISER', 'AGENCY', 'PREMIUM', 'PRO_OWNER', 'PARTNER', 'ADMIN')),
  enabled boolean not null default false,
  updated_by text references ika_users (id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (module_code, category)
);

insert into ika_monetization_account_rules (module_code, category)
select m.code, c.category
from ika_monetization_modules m
cross join (values ('STANDARD'), ('ADVERTISER'), ('AGENCY'), ('PREMIUM'), ('PRO_OWNER'), ('PARTNER'), ('ADMIN')) as c (category)
on conflict do nothing;

-- Niveau 4 (pays) : pays autorisés par module. Absence de ligne = pays non autorisé.
create table if not exists ika_monetization_country_rules (
  module_code text not null references ika_monetization_modules (code) on delete cascade,
  country_code char(2) not null references ika_countries (code),
  enabled boolean not null default false,
  updated_by text references ika_users (id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (module_code, country_code)
);

-- Catalogue commercial central (§16). Prix entier dans la plus petite unité de la devise ; jamais lu depuis le navigateur.
create table if not exists ika_commercial_products (
  id text primary key,
  code text not null unique check (code ~ '^[A-Z0-9_]{3,40}$'),
  name text not null check (char_length(name) between 2 and 80),
  description text not null default '' check (char_length(description) <= 500),
  module_code text not null references ika_monetization_modules (code),
  categories text[] not null default '{}',
  country_code char(2) not null references ika_countries (code),
  currency char(3) not null check (currency ~ '^[A-Z]{3}$'),
  pricing_mode text not null check (pricing_mode in ('FIXED', 'PER_PERIOD', 'PERCENT')),
  amount bigint not null default 0 check (amount >= 0 and amount <= 1000000000),
  rate_bp integer check (rate_bp is null or rate_bp between 1 and 10000),
  duration_days integer check (duration_days is null or duration_days between 1 and 3660),
  quantity integer check (quantity is null or quantity > 0),
  conditions text not null default '' check (char_length(conditions) <= 4000),
  terms_version integer not null default 0 check (terms_version >= 0),
  active boolean not null default false,
  valid_from timestamptz,
  valid_until timestamptz,
  legacy_offer_code text references ika_offers (code) on delete set null,
  created_by text references ika_users (id) on delete set null,
  updated_by text references ika_users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (valid_from is null or valid_until is null or valid_from < valid_until),
  check (pricing_mode <> 'PERCENT' or rate_bp is not null),
  check (pricing_mode <> 'PER_PERIOD' or duration_days is not null)
);
create index if not exists ika_commercial_products_module_idx on ika_commercial_products (module_code, country_code) where active;

-- Permissions économiques (§26). Accordées au seul SUPERADMIN ; délégables individuellement sauf l'activation des modules.
insert into ika_permissions (code, label, delegable) values
  ('economie.modules', 'Activer ou désactiver la monétisation, ses modules, catégories et pays', false),
  ('economie.revenus', 'Consulter les revenus', true),
  ('economie.paiements', 'Consulter les paiements', true),
  ('economie.tarifs', 'Modifier les tarifs du catalogue commercial', true),
  ('economie.produits', 'Gérer les produits du catalogue commercial', true),
  ('economie.commissions', 'Valider les commissions', true),
  ('economie.retraits', 'Valider les retraits', true),
  ('economie.remboursements', 'Gérer les remboursements', true),
  ('economie.partenaires', 'Consulter les données des partenaires', true),
  ('economie.campagnes', 'Gérer les campagnes commerciales', true),
  ('economie.rapports', 'Consulter les rapports économiques', true)
on conflict (code) do nothing;

insert into ika_role_permissions (role, permission_code)
select 'SUPERADMIN', code from ika_permissions where code like 'economie.%'
on conflict do nothing;
