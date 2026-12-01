-- TASK-016 : socle SQL des abonnements d'agence et du sponsoring de campagnes.
-- Migration ADDITIVE uniquement. Les produits, formules et diffusions restent désactivés par défaut.
-- Les paiements et commandes restent dans le moteur existant (ika_commercial_orders / ika_payments).
-- Aucun champ Premium historique n'est modifié. Aucun profil ni aucune annonce n'est supprimé.
-- Retour arrière : scripts/rollback/113_agency_subscriptions_sponsoring_down.sql

alter table ika_order_items
  add column if not exists duration_months smallint
  check (duration_months is null or (product_code in ('AGENCY_STANDARD', 'AGENCY_PROFESSIONNELLE', 'AGENCY_ENTREPRISE') and duration_months in (1, 3, 6, 12)));

-- Catalogue des formules agence : les prix restent dans ika_commercial_products (source tarifaire unique).
create table if not exists ika_agency_plans (
  code text primary key check (code in ('STANDARD', 'PROFESSIONNELLE', 'ENTREPRISE')),
  label text not null check (char_length(label) between 2 and 80),
  rank smallint not null unique check (rank between 1 and 3),
  product_code text not null unique references ika_commercial_products(code) on delete restrict,
  benefits jsonb not null default '{}'::jsonb check (jsonb_typeof(benefits) = 'object'),
  active boolean not null default false,
  updated_by text references ika_users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Tarifs indicatifs uniquement : tous les produits restent inactifs jusqu'à décision explicite du Superadmin.
insert into ika_commercial_products
  (id, code, name, description, module_code, categories, country_code, currency, pricing_mode, amount,
   duration_days, quantity, conditions, terms_version, active)
values
  ('task016-agency-standard', 'AGENCY_STANDARD', 'Abonnement agence Standard', 'Formule agence Standard — tarif mensuel indicatif.', 'SUBSCRIPTIONS', array['AGENCY'], 'ML', 'XOF', 'FIXED', 5000, null, null, 'Prix mensuel indicatif. Durée choisie à la commande : 1, 3, 6 ou 12 mois. Total = prix mensuel × nombre de mois.', 1, false),
  ('task016-agency-professionnelle', 'AGENCY_PROFESSIONNELLE', 'Abonnement agence Professionnelle', 'Formule agence Professionnelle — tarif mensuel indicatif.', 'SUBSCRIPTIONS', array['AGENCY'], 'ML', 'XOF', 'FIXED', 15000, null, null, 'Prix mensuel indicatif. Durée choisie à la commande : 1, 3, 6 ou 12 mois. Total = prix mensuel × nombre de mois.', 1, false),
  ('task016-agency-entreprise', 'AGENCY_ENTREPRISE', 'Abonnement agence Entreprise', 'Formule agence Entreprise — tarif mensuel indicatif.', 'SUBSCRIPTIONS', array['AGENCY'], 'ML', 'XOF', 'FIXED', 30000, null, null, 'Prix mensuel indicatif. Durée choisie à la commande : 1, 3, 6 ou 12 mois. Total = prix mensuel × nombre de mois.', 1, false),
  ('task016-sponsor-3d', 'SPONSOR_CAMPAIGN_3D', 'Sponsoring de campagne — 3 jours', 'Campagne sponsorisée, diffusion après paiement et validation.', 'SPONSORED', array['AGENCY', 'ADVERTISER'], 'ML', 'XOF', 'FIXED', 1000, 3, null, 'Tarif indicatif. Une campagne, un emplacement principal ; diffusion après paiement confirmé et validation.', 1, false),
  ('task016-sponsor-7d', 'SPONSOR_CAMPAIGN_7D', 'Sponsoring de campagne — 7 jours', 'Campagne sponsorisée, diffusion après paiement et validation.', 'SPONSORED', array['AGENCY', 'ADVERTISER'], 'ML', 'XOF', 'FIXED', 2000, 7, null, 'Tarif indicatif. Une campagne, un emplacement principal ; diffusion après paiement confirmé et validation.', 1, false),
  ('task016-sponsor-15d', 'SPONSOR_CAMPAIGN_15D', 'Sponsoring de campagne — 15 jours', 'Campagne sponsorisée, diffusion après paiement et validation.', 'SPONSORED', array['AGENCY', 'ADVERTISER'], 'ML', 'XOF', 'FIXED', 3500, 15, null, 'Tarif indicatif. Une campagne, un emplacement principal ; diffusion après paiement confirmé et validation.', 1, false),
  ('task016-sponsor-30d', 'SPONSOR_CAMPAIGN_30D', 'Sponsoring de campagne — 30 jours', 'Campagne sponsorisée, diffusion après paiement et validation.', 'SPONSORED', array['AGENCY', 'ADVERTISER'], 'ML', 'XOF', 'FIXED', 5000, 30, null, 'Tarif indicatif. Une campagne, un emplacement principal ; diffusion après paiement confirmé et validation.', 1, false)
on conflict (code) do nothing;

insert into ika_agency_plans (code, label, rank, product_code)
values
  ('STANDARD', 'Standard', 1, 'AGENCY_STANDARD'),
  ('PROFESSIONNELLE', 'Professionnelle', 2, 'AGENCY_PROFESSIONNELLE'),
  ('ENTREPRISE', 'Entreprise', 3, 'AGENCY_ENTREPRISE')
on conflict (code) do nothing;

-- Une seule souscription courante par compte agence. Les anciennes souscriptions résiliées restent historisées.
create table if not exists ika_agency_subscriptions (
  id uuid primary key default gen_random_uuid(),
  agency_user_id text not null references ika_users(id) on delete restrict,
  plan_code text not null references ika_agency_plans(code) on delete restrict,
  status text not null default 'SCHEDULED'
    check (status in ('SCHEDULED', 'ACTIVE', 'EXPIRING', 'GRACE', 'SUSPENDED', 'CANCELLED')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  grace_ends_at timestamptz not null,
  last_order_id text references ika_commercial_orders(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (starts_at < ends_at),
  check (ends_at <= grace_ends_at)
);
create unique index if not exists ika_agency_subscriptions_current_uidx
  on ika_agency_subscriptions(agency_user_id) where status <> 'CANCELLED';
create index if not exists ika_agency_subscriptions_status_idx
  on ika_agency_subscriptions(status, ends_at, grace_ends_at);

-- Photographie immuable de chaque période achetée : le plan, le prix et les avantages ne changent pas rétroactivement.
create table if not exists ika_agency_subscription_periods (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references ika_agency_subscriptions(id) on delete restrict,
  order_id text not null unique references ika_commercial_orders(id) on delete restrict,
  plan_code text not null check (plan_code in ('STANDARD', 'PROFESSIONNELLE', 'ENTREPRISE')),
  duration_months smallint not null check (duration_months in (1, 3, 6, 12)),
  monthly_amount bigint not null check (monthly_amount >= 0),
  total_amount bigint not null check (total_amount >= 0),
  currency char(3) not null check (currency ~ '^[A-Z]{3}$'),
  benefits_snapshot jsonb not null default '{}'::jsonb check (jsonb_typeof(benefits_snapshot) = 'object'),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'ACTIVE'
    check (status in ('ACTIVE', 'SUPERSEDED', 'REFUND_REQUESTED', 'REFUNDED', 'CANCELLED')),
  created_at timestamptz not null default now(),
  check (starts_at < ends_at),
  check (total_amount = monthly_amount * duration_months)
);
create index if not exists ika_agency_subscription_periods_subscription_idx
  on ika_agency_subscription_periods(subscription_id, starts_at desc);
create index if not exists ika_agency_subscription_periods_status_idx
  on ika_agency_subscription_periods(status, ends_at);

-- Journal métier append-only par convention de service : renouvellements, alertes, suspension, changements et décisions de remboursement.
create table if not exists ika_agency_subscription_events (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references ika_agency_subscriptions(id) on delete restrict,
  period_id uuid references ika_agency_subscription_periods(id) on delete restrict,
  actor_id text,
  event_type text not null check (event_type in (
    'CREATED', 'RENEWED', 'EXPIRING_WARNING', 'GRACE_STARTED', 'SUSPENDED',
    'REACTIVATED', 'PLAN_CHANGED', 'CANCELLED', 'REFUND_REQUESTED',
    'REFUND_APPROVED', 'REFUND_REJECTED', 'NOTIFICATION_SENT'
  )),
  from_status text,
  to_status text,
  reason text not null default '' check (char_length(reason) <= 500),
  details jsonb not null default '{}'::jsonb check (jsonb_typeof(details) = 'object'),
  created_at timestamptz not null default now()
);
create index if not exists ika_agency_subscription_events_subscription_idx
  on ika_agency_subscription_events(subscription_id, created_at, id);
create index if not exists ika_agency_subscription_events_type_idx
  on ika_agency_subscription_events(event_type, created_at desc);

-- Protection SQL de l'historique : aucune modification, suppression ou troncature.
create or replace function ika_agency_subscription_events_guard() returns trigger
language plpgsql as '
begin
  raise exception ''ika_agency_subscription_events est un journal append-only (opération % refusée)'', tg_op;
end;
';
drop trigger if exists ika_agency_subscription_events_no_change on ika_agency_subscription_events;
create trigger ika_agency_subscription_events_no_change
  before update or delete on ika_agency_subscription_events
  for each row execute function ika_agency_subscription_events_guard();
drop trigger if exists ika_agency_subscription_events_no_truncate on ika_agency_subscription_events;
create trigger ika_agency_subscription_events_no_truncate
  before truncate on ika_agency_subscription_events
  for each statement execute function ika_agency_subscription_events_guard();

-- Une seule commande de sponsoring peut être en attente par campagne, même en cas de double clic.
create unique index if not exists ika_commercial_orders_campaign_pending_uq
  on ika_commercial_orders(target_id)
  where target_type = 'campaign' and status in ('PENDING', 'PAYMENT_INITIATED');

-- Extension des campagnes existantes : une campagne conserve un seul emplacement principal et un compteur réel d'impressions.
alter table ika_campaigns add column if not exists sponsored_placement text
  check (sponsored_placement is null or sponsored_placement in ('HOMEPAGE', 'CITY', 'NEIGHBORHOOD', 'CATEGORY', 'RECOMMENDATIONS'));
alter table ika_campaigns add column if not exists sponsored_city text;
alter table ika_campaigns add column if not exists sponsored_neighborhood text;
alter table ika_campaigns add column if not exists sponsored_category text;
alter table ika_campaigns add column if not exists sponsorship_order_id text
  references ika_commercial_orders(id) on delete set null;
alter table ika_campaigns add column if not exists impressions_count bigint not null default 0
  check (impressions_count >= 0);
alter table ika_campaigns add column if not exists last_shown_at timestamptz;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'ika_campaigns_sponsored_context_check') then
    alter table ika_campaigns add constraint ika_campaigns_sponsored_context_check check (
      (sponsored_placement is null or kind = 'SPONSORED')
      and (sponsored_placement is distinct from 'CITY' or nullif(btrim(sponsored_city), '') is not null)
      and (sponsored_placement is distinct from 'NEIGHBORHOOD' or
        (nullif(btrim(sponsored_city), '') is not null and nullif(btrim(sponsored_neighborhood), '') is not null))
      and (sponsored_placement is distinct from 'CATEGORY' or nullif(btrim(sponsored_category), '') is not null)
    );
  end if;
end;
$$;

create unique index if not exists ika_campaigns_sponsorship_order_uidx
  on ika_campaigns(sponsorship_order_id) where sponsorship_order_id is not null;
create index if not exists ika_campaigns_sponsored_rotation_idx
  on ika_campaigns(sponsored_placement, sponsored_city, sponsored_neighborhood, sponsored_category,
                   impressions_count, last_shown_at, id)
  where kind = 'SPONSORED' and status = 'ACTIVE' and sponsorship_order_id is not null;
