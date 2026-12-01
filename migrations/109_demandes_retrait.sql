-- Phase 5, lot 5, étape 1 (TASK-014) : demandes de retrait des apporteurs et moyens de paiement (cahier d'ordonnance §20.1).
-- Migration ADDITIVE : trois tables nouvelles, une séquence, un réglage de seuils. Aucune table ni colonne existante modifiée.
-- Aucun versement et AUCUNE écriture au journal financier ici : l'écriture PAYOUT viendra à l'exécution confirmée (étape 2).
-- RÈGLE ABSOLUE (§3.4) : rien n'est actif après cette migration. Interrupteur général : réglage « payouts » de ika_superadmin_settings ;
-- absent = coupé (aucune ligne « payouts » insérée ici). Les modes manuel et via l'API (étapes 2 et 4) auront leurs propres interrupteurs.
-- Seuils (décision du propriétaire du 01/12/2026, points de départ sans donnée de volume, réglables par le Superadmin) : réglage
-- « payout_limits », par devise : XOF minimum 5 000, maximum 200 000, seconde validation au-dessus de 100 000. Une devise sans seuils
-- est refusée. on conflict do nothing : une réexécution ne remet jamais à zéro un réglage déjà décidé.
-- Demandes et événements : pas de clé étrangère vers les comptes ni les apporteurs, comme le journal (une trace financière survit à la
-- suppression d'un compte) ; la demande garde une copie du moyen de paiement au moment de la demande.
-- Relançable sans effet (if not exists / on conflict do nothing / drop … if exists).
-- Retour arrière : scripts/rollback/109_demandes_retrait_down.sql (à lancer AVANT celui de la 108).

-- Moyen de paiement des retraits : un seul par apporteur. Changer d'opérateur, de numéro ou de titulaire le remet en vérification.
create table if not exists ika_payout_methods (
  id text primary key,
  partner_id text not null unique references ika_referral_partners (id) on delete cascade,
  operator text not null check (operator in ('ORANGE_MONEY', 'WAVE', 'MOOV_MONEY')),
  phone text not null check (phone ~ '^\+[1-9][0-9]{7,14}$'),
  holder_name text not null check (char_length(holder_name) between 2 and 120),
  status text not null default 'PENDING' check (status in ('PENDING', 'VERIFIED', 'REJECTED')),
  verified_by text,
  verified_at timestamptz,
  verification_note text not null default '' check (char_length(verification_note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((status = 'VERIFIED') = (verified_at is not null))
);

create sequence if not exists ika_payout_request_seq;

-- Demande de retrait. Montant entier dans la plus petite unité de la devise. « test » : demande sur le solde d'essai (fournisseur « fake »),
-- jamais présentée ni versée comme réelle. Statuts : REQUESTED et APPROVED sont « ouverts » (ils réservent le solde).
create table if not exists ika_payout_requests (
  id text primary key,
  reference text not null unique
    default ('RT-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('ika_payout_request_seq')::text, 8, '0')),
  partner_id text not null,
  user_id text not null,
  amount bigint not null check (amount > 0),
  currency char(3) not null check (currency ~ '^[A-Z]{3}$'),
  test boolean not null default false,
  status text not null default 'REQUESTED' check (status in ('REQUESTED', 'APPROVED', 'REJECTED', 'CANCELLED', 'PAID', 'FAILED')),
  method_id text not null,
  operator text not null check (operator in ('ORANGE_MONEY', 'WAVE', 'MOOV_MONEY')),
  phone text not null check (phone ~ '^\+[1-9][0-9]{7,14}$'),
  holder_name text not null check (char_length(holder_name) between 2 and 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  closed_at timestamptz,
  check ((status in ('REQUESTED', 'APPROVED')) = (closed_at is null))
);
create index if not exists ika_payout_requests_partner_idx on ika_payout_requests (partner_id, currency, test) where status in ('REQUESTED', 'APPROVED');
create index if not exists ika_payout_requests_time_idx on ika_payout_requests (created_at desc, id desc);

-- Historique des demandes et des moyens de paiement, en AJOUT SEUL (UPDATE, DELETE et TRUNCATE refusés).
create table if not exists ika_payout_events (
  id bigint generated always as identity primary key,
  partner_id text not null,
  request_id text,
  kind text not null check (kind ~ '^[A-Z_]{3,40}$'),
  from_status text,
  to_status text,
  actor_id text not null,
  note text not null default '' check (char_length(note) <= 500),
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists ika_payout_events_request_idx on ika_payout_events (request_id, id) where request_id is not null;
create index if not exists ika_payout_events_partner_idx on ika_payout_events (partner_id, id);

create or replace function ika_payout_events_guard() returns trigger language plpgsql as $$
begin
  raise exception 'ika_payout_events est en ajout seul (opération % refusée)', tg_op;
end $$;
drop trigger if exists ika_payout_events_no_change on ika_payout_events;
create trigger ika_payout_events_no_change before update or delete on ika_payout_events
  for each row execute function ika_payout_events_guard();
drop trigger if exists ika_payout_events_no_truncate on ika_payout_events;
create trigger ika_payout_events_no_truncate before truncate on ika_payout_events
  for each statement execute function ika_payout_events_guard();

-- Seuils de départ (pas un interrupteur : sans le réglage « payouts », aucune demande n'est possible).
insert into ika_superadmin_settings (key, value)
values ('payout_limits', '{"XOF": {"min": 5000, "max": 200000, "secondApproval": 100000}}'::jsonb)
on conflict (key) do nothing;
