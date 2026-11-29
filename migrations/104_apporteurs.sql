-- Système économique, Phase 4 (apporteurs d'affaires), socle : cahier d'ordonnance du 28/11/2026, §14.
-- Migration ADDITIVE : cinq tables nouvelles, aucune table existante modifiée. Relançable sans effet (if not exists).
-- DISTINCT de l'annuaire des partenaires commerciaux (ika_partners, page « Partenaires »), qui n'est pas touché.
-- Aucun barème n'est créé ici : sans ligne active dans ika_referral_rates, aucune commission n'existe (tout est inactif par défaut, §3.4).
-- Pas de commission multiniveau : rien ici ne relie un partenaire à un autre partenaire (§14.6).
-- Retour arrière : scripts/rollback/104_apporteurs_down.sql

-- Partenaire apporteur : un compte utilisateur, validé par l'équipe. Le code sert de lien de recommandation et de code de parrainage.
create table if not exists ika_referral_partners (
  id text primary key,
  user_id text not null unique references ika_users (id) on delete cascade,
  code text not null unique check (code ~ '^[A-Z0-9]{6,12}$'),
  status text not null default 'PENDING' check (status in ('PENDING', 'ACTIVE', 'SUSPENDED', 'REJECTED')),
  full_name text not null check (char_length(full_name) between 2 and 120),
  phone text not null check (char_length(phone) between 6 and 30),
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  city text not null check (char_length(city) between 1 and 80),
  address text not null default '' check (char_length(address) <= 200),
  activity_type text not null check (char_length(activity_type) between 2 and 80),
  payout_method text not null default '' check (char_length(payout_method) <= 40),
  terms_version integer not null check (terms_version >= 1),
  terms_accepted_at timestamptz not null default now(),
  decided_by text references ika_users (id) on delete set null,
  decided_at timestamptz,
  decision_note text not null default '' check (char_length(decision_note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ika_referral_partners_status_idx on ika_referral_partners (status, created_at);

-- Attribution d'un prospect à un apporteur. Un prospect n'a qu'une attribution en cours : le premier apporteur gagne (décision du 29/11/2026).
create table if not exists ika_referral_attributions (
  id text primary key,
  partner_id text not null references ika_referral_partners (id) on delete cascade,
  prospect_user_id text not null references ika_users (id) on delete cascade,
  origin text not null check (origin in ('LINK', 'CODE', 'STAFF')),
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'EXPIRED', 'CONTESTED', 'CANCELLED')),
  attributed_at timestamptz not null default now(),
  valid_until timestamptz not null,
  decision_note text not null default '' check (char_length(decision_note) <= 500),
  decided_by text references ika_users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (valid_until > attributed_at)
);
create unique index if not exists ika_referral_attributions_prospect_idx on ika_referral_attributions (prospect_user_id) where status in ('ACTIVE', 'CONTESTED');
create index if not exists ika_referral_attributions_partner_idx on ika_referral_attributions (partner_id, status);

-- Barème configurable par activité et par pays (montant entier dans la plus petite unité de la devise). Inactif tant que le Superadmin ne l'active pas.
create table if not exists ika_referral_rates (
  activity text not null check (activity in ('OWNER_REFERRED', 'AGENCY_CLIENT')),
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  amount bigint not null check (amount >= 0 and amount <= 1000000000),
  active boolean not null default false,
  updated_by text references ika_users (id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (activity, country_code)
);

-- Commission potentielle d'un apport résultat vérifiable. Le barème est COPIÉ au moment de l'apport (rate_snapshot) : un changement ultérieur ne la modifie pas.
-- Aucun versement ici : le journal financier, les répartitions et les retraits viennent en Phase 5.
create table if not exists ika_referral_commissions (
  id text primary key,
  partner_id text not null references ika_referral_partners (id) on delete cascade,
  attribution_id text references ika_referral_attributions (id) on delete set null,
  activity text not null check (activity in ('OWNER_REFERRED', 'AGENCY_CLIENT')),
  prospect_user_id text not null,
  source_type text not null check (source_type in ('ADVERTISER_APPLICATION', 'ORDER')),
  source_id text not null,
  amount bigint not null check (amount >= 0 and amount <= 1000000000),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  status text not null default 'PENDING' check (status in ('PENDING', 'VALIDATED', 'BLOCKED', 'CANCELLED')),
  rate_snapshot jsonb not null default '{}'::jsonb,
  note text not null default '' check (char_length(note) <= 500),
  decided_by text references ika_users (id) on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
-- Une seule commission par activité et par prospect (protection contre la double commission), sauf si la précédente est annulée.
create unique index if not exists ika_referral_commissions_once_idx on ika_referral_commissions (activity, prospect_user_id) where status <> 'CANCELLED';
create index if not exists ika_referral_commissions_partner_idx on ika_referral_commissions (partner_id, status, created_at);

-- Historique des revendications et des décisions (revendication refusée, conflit, contestation, validation) : jamais modifié.
create table if not exists ika_referral_events (
  id text primary key,
  partner_id text references ika_referral_partners (id) on delete cascade,
  prospect_user_id text,
  attribution_id text,
  kind text not null check (char_length(kind) between 2 and 40),
  note text not null default '' check (char_length(note) <= 500),
  actor_id text,
  created_at timestamptz not null default now()
);
create index if not exists ika_referral_events_partner_idx on ika_referral_events (partner_id, created_at);
