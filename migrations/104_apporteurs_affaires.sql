-- Système économique, Phase 4 : programme des apporteurs d'affaires (cahier d'ordonnance v1.0 du 28/11/2026, §14 ; décisions du 29/11/2026).
-- Distinct de l'annuaire des partenaires commerciaux (ika_partners), qui n'est pas touché.
-- Règles : priorité au premier apporteur dont l'attribution est encore valable ; validité configurable (90 jours par défaut, réglage
-- « referral » de ika_superadmin_settings) ; commissions validées à la main ; AUCUN paiement en Phase 4 ; aucune commission multiniveau :
-- un partenaire n'a pas de « parrain » enregistré et aucune activité ne rémunère le recrutement d'un partenaire.
-- Migration ADDITIVE et relançable. Barème inactif à 0 : aucun montant n'est inscrit en dur. Retour arrière : scripts/rollback/104_apporteurs_affaires_down.sql

create table if not exists ika_referral_partners (
  id text primary key,
  user_id text not null unique references ika_users (id) on delete cascade,
  code text unique check (code is null or code ~ '^[A-Z0-9]{6,12}$'),
  status text not null default 'PENDING' check (status in ('PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED')),
  name text not null check (length(name) between 2 and 120),
  phone text not null check (length(phone) between 6 and 30),
  email text not null default '' check (length(email) <= 254),
  country_code char(2) not null,
  city text not null check (length(city) between 2 and 80),
  address text not null default '' check (length(address) <= 200),
  activity_type text not null check (length(activity_type) between 2 and 80),
  documents text not null default '' check (length(documents) <= 2000),
  payout_method text not null check (payout_method in ('MOBILE_MONEY', 'BANK_TRANSFER', 'CASH')),
  payout_details text not null default '' check (length(payout_details) <= 200),
  rules_version integer not null check (rules_version >= 1),
  rules_accepted_at timestamptz not null,
  reviewed_by text references ika_users (id) on delete set null,
  reviewed_at timestamptz,
  review_note text not null default '' check (length(review_note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ika_referral_partners_status_idx on ika_referral_partners (status, created_at);

-- Barème configurable (§14.4). Les montants indicatifs du cahier ne sont PAS inscrits : 0 et inactif tant que le propriétaire n'a rien réglé.
create table if not exists ika_referral_activities (
  code text primary key check (code ~ '^[A-Z_]{3,40}$'),
  label text not null,
  prospect_type text not null check (prospect_type in ('OWNER', 'BUYER', 'TENANT', 'AGENCY')),
  amount bigint not null default 0 check (amount >= 0),
  currency char(3) not null default 'XOF',
  active boolean not null default false,
  updated_by text references ika_users (id) on delete set null,
  updated_at timestamptz not null default now()
);
insert into ika_referral_activities (code, label, prospect_type) values
  ('OWNER_VERIFIED', 'Propriétaire vérifié apporté', 'OWNER'),
  ('AGENCY_CLIENT', 'Agence cliente apportée', 'AGENCY'),
  ('BUYER_QUALIFIED', 'Acheteur qualifié apporté', 'BUYER'),
  ('RENTAL_CONCLUDED', 'Location conclue', 'TENANT'),
  ('SALE_CONCLUDED', 'Vente conclue', 'BUYER')
on conflict (code) do nothing;

-- Attribution d'un prospect à un apporteur (§14.5). prospect_key : « user:<id> » ou « phone:<numéro normalisé> ».
create table if not exists ika_referral_attributions (
  id text primary key,
  partner_id text not null references ika_referral_partners (id) on delete restrict,
  prospect_key text not null check (prospect_key ~ '^(user|phone):.{3,80}$'),
  prospect_user_id text references ika_users (id) on delete set null,
  prospect_label text not null default '' check (length(prospect_label) <= 120),
  prospect_type text check (prospect_type is null or prospect_type in ('OWNER', 'BUYER', 'TENANT', 'AGENCY')),
  origin text not null check (origin in ('LINK', 'CODE', 'DECLARED')),
  status text not null check (status in ('ACTIVE', 'REJECTED', 'CONTESTED')),
  priority_note text not null default '' check (length(priority_note) <= 500),
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ika_referral_attributions_prospect_idx on ika_referral_attributions (prospect_key, created_at, id);
create index if not exists ika_referral_attributions_partner_idx on ika_referral_attributions (partner_id, created_at desc);

-- Commission liée à une activité réelle et vérifiable (§14.6) ; montant copié du barème à la déclaration.
create table if not exists ika_referral_commissions (
  id text primary key,
  attribution_id text not null references ika_referral_attributions (id) on delete restrict,
  partner_id text not null references ika_referral_partners (id) on delete restrict,
  activity_code text not null references ika_referral_activities (code),
  listing_id text references ika_listings (id) on delete set null,
  evidence text not null check (length(evidence) between 5 and 2000),
  amount bigint not null check (amount >= 0),
  currency char(3) not null,
  status text not null default 'PENDING' check (status in ('PENDING', 'VALIDATED', 'BLOCKED', 'REJECTED')),
  decided_by text references ika_users (id) on delete set null,
  decided_at timestamptz,
  decision_note text not null default '' check (length(decision_note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (attribution_id, activity_code)
);
create index if not exists ika_referral_commissions_status_idx on ika_referral_commissions (status, created_at);

-- Contestations (§14.5) : d'une attribution perdue (priorité) ou d'une commission refusée ou bloquée.
create table if not exists ika_referral_disputes (
  id text primary key,
  partner_id text not null references ika_referral_partners (id) on delete restrict,
  attribution_id text references ika_referral_attributions (id) on delete restrict,
  commission_id text references ika_referral_commissions (id) on delete restrict,
  reason text not null check (length(reason) between 10 and 2000),
  status text not null default 'OPEN' check (status in ('OPEN', 'ACCEPTED', 'REJECTED')),
  decided_by text references ika_users (id) on delete set null,
  decided_at timestamptz,
  decision_note text not null default '' check (length(decision_note) <= 500),
  created_at timestamptz not null default now(),
  check ((attribution_id is null) <> (commission_id is null))
);
create unique index if not exists ika_referral_disputes_open_idx on ika_referral_disputes (coalesce(attribution_id, commission_id)) where status = 'OPEN';

-- Historique (append-only par usage) de tout le programme.
create table if not exists ika_referral_events (
  id text primary key,
  partner_id text references ika_referral_partners (id) on delete cascade,
  subject_type text not null check (subject_type in ('PARTNER', 'ATTRIBUTION', 'COMMISSION', 'DISPUTE', 'SETTINGS')),
  subject_id text not null,
  action text not null check (length(action) between 2 and 40),
  actor_id text references ika_users (id) on delete set null,
  note text not null default '' check (length(note) <= 500),
  created_at timestamptz not null default clock_timestamp()
);
create index if not exists ika_referral_events_partner_idx on ika_referral_events (partner_id, created_at desc);
