-- Phase 5, lot 1 : journal financier central (cahier d'ordonnance §19). Migration ADDITIVE : aucune table ni colonne existante modifiée.
-- En ajout seul : UPDATE, DELETE et TRUNCATE sont refusés. Une correction est une nouvelle écriture liée (reverses_id).
-- Aucune clé étrangère vers les comptes, paiements ou commandes : l'écriture doit survivre à leur suppression.
-- Alimenté par un déclencheur sur ika_payments, donc dans la même transaction que la confirmation, quel que soit le chemin du code.
-- Dépendance : la fonction du déclencheur lit ika_payments.currency et ika_payments.order_id (migration 100). Retour arrière : annuler la 106
-- AVANT la 101 et la 100, sinon tout changement de statut de paiement échouerait (voir scripts/rollback/LISEZ-MOI.md).
-- Retour arrière : scripts/rollback/106_journal_financier_down.sql
create sequence if not exists ika_financial_entry_seq;

create table if not exists ika_financial_entries (
  id bigint generated always as identity primary key,
  reference text not null unique
    default ('JF-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('ika_financial_entry_seq')::text, 8, '0')),
  entry_type text not null check (entry_type in ('COLLECTION', 'PLATFORM_REVENUE', 'PARTNER_COMMISSION', 'AGENCY_COMMISSION',
    'THIRD_PARTY_DUE', 'REFUND', 'PAYOUT', 'ADJUSTMENT', 'PROVIDER_FEE', 'OTHER')),
  -- Entier dans la plus petite unité de la devise ; positif = entrée, négatif = sortie.
  amount bigint not null check (amount <> 0),
  currency char(3) not null check (currency ~ '^[A-Z]{3}$'),
  status text not null default 'VALIDATED' check (status = 'VALIDATED'),
  origin text not null,           -- PAYMENT (au fil de l'eau), BACKFILL (reprise de l'historique), MANUAL
  payment_id text,
  order_id text,
  payer_id text,
  beneficiary text not null,      -- 'IKA' pour la plateforme ; sinon identifiant du bénéficiaire
  provider text,                  -- « fake » = paiement d'essai, à ne jamais présenter comme réel
  provider_ref text,              -- REFUND : référence du remboursement connue AU PASSAGE à REFUNDED (voir la note devant l'écriture REFUND)
  author text not null,           -- 'provider', 'system' ou identifiant du membre de l'équipe
  justification text,
  reverses_id bigint references ika_financial_entries (id),
  occurred_at timestamptz not null,
  created_at timestamptz not null default now(),
  check (entry_type <> 'COLLECTION' or amount > 0),
  check (entry_type <> 'REFUND' or amount < 0),
  check (entry_type <> 'ADJUSTMENT' or (reverses_id is not null and justification is not null))
);
-- Un paiement n'est encaissé qu'une fois et remboursé qu'une fois.
create unique index if not exists ika_financial_entries_payment_idx on ika_financial_entries (payment_id, entry_type)
  where payment_id is not null and entry_type in ('COLLECTION', 'REFUND');
create index if not exists ika_financial_entries_time_idx on ika_financial_entries (occurred_at desc, id desc);
create index if not exists ika_financial_entries_order_idx on ika_financial_entries (order_id) where order_id is not null;

create or replace function ika_financial_entries_guard() returns trigger language plpgsql as $$
begin
  raise exception 'ika_financial_entries est en ajout seul (opération % refusée)', tg_op;
end $$;
drop trigger if exists ika_financial_entries_no_change on ika_financial_entries;
create trigger ika_financial_entries_no_change before update or delete on ika_financial_entries
  for each row execute function ika_financial_entries_guard();
drop trigger if exists ika_financial_entries_no_truncate on ika_financial_entries;
create trigger ika_financial_entries_no_truncate before truncate on ika_financial_entries
  for each statement execute function ika_financial_entries_guard();

-- Écritures d'un paiement dans l'état donné. Rejouable : l'index unique ignore ce qui existe déjà.
-- Un paiement remboursé a d'abord été encaissé : les deux écritures sont produites.
create or replace function ika_financial_record_payment(p ika_payments, source text) returns void language plpgsql as $$
declare collected ika_financial_entries;
begin
  if p.status not in ('PAID', 'REFUNDED') then return; end if;
  if p.status = 'REFUNDED' and p.paid_at is null then return; end if; -- jamais encaissé : rien à écrire
  insert into ika_financial_entries (entry_type, amount, currency, origin, payment_id, order_id, payer_id, beneficiary, provider, provider_ref, author, occurred_at)
  values ('COLLECTION', p.amount_xof, p.currency, source, p.id, p.order_id, p.user_id, 'IKA', p.provider, p.provider_ref,
          case when source = 'BACKFILL' then 'system' else 'provider' end, coalesce(p.paid_at, p.created_at))
  on conflict do nothing;
  if p.status <> 'REFUNDED' then return; end if;
  select * into collected from ika_financial_entries where payment_id = p.id and entry_type = 'COLLECTION';
  -- Remboursement noté par l'équipe avant la confirmation du fournisseur : refund_ref est alors vide, et la confirmation la complète plus tard
  -- SANS changer le statut, donc sans relancer ce déclencheur. Le journal étant en ajout seul, provider_ref reste vide pour cette écriture.
  -- La référence et la date de confirmation du fournisseur restent dans ika_payments (refund_ref, refund_confirmed_at), liées par payment_id.
  insert into ika_financial_entries (entry_type, amount, currency, origin, payment_id, order_id, payer_id, beneficiary, provider, provider_ref, author, justification, reverses_id, occurred_at)
  values ('REFUND', -collected.amount, collected.currency, source, p.id, p.order_id, p.user_id, 'IKA', p.provider, p.refund_ref,
          coalesce(p.refunded_by, 'system'), p.refund_reason, collected.id, coalesce(p.refunded_at, now()))
  on conflict do nothing;
end $$;

create or replace function ika_financial_on_payment() returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' then
    if old.status is not distinct from new.status then return null; end if;
  end if;
  perform ika_financial_record_payment(new, 'PAYMENT');
  return null;
end $$;
drop trigger if exists ika_financial_payment on ika_payments;
create trigger ika_financial_payment after insert or update of status on ika_payments
  for each row execute function ika_financial_on_payment();

-- Reprise de l'historique : paiements déjà confirmés ou remboursés avant cette migration.
select ika_financial_record_payment(p, 'BACKFILL') from ika_payments p
 where p.status in ('PAID', 'REFUNDED') order by coalesce(p.paid_at, p.created_at), p.id;
