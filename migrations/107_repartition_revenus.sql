-- Phase 5, lot 3, étape 2 : règles et résultats de la répartition des revenus (cahier d'ordonnance §21, TASK-011).
-- Migration ADDITIVE : aucune table ni colonne existante modifiée, aucune clé étrangère vers une table existante.
-- RÈGLE ABSOLUE : rien n'est actif après cette migration (aucune règle insérée ; une règle naît avec active = false).
-- Interrupteur dédié : le réglage « revenue_split » de ika_superadmin_settings ; absent = désactivé (aucune ligne insérée ici).
-- Relançable sans effet (if not exists / create or replace / drop trigger if exists).
-- Retour arrière : scripts/rollback/107_repartition_revenus_down.sql

-- Les conditions suivent server/lib/split-rules.js : objet dont les clés sont productCodes, modules, countries ou categories,
-- chacune associée à une liste (une clé inconnue ou une valeur qui n'est pas une liste est refusée, comme dans ruleErrors).
create or replace function ika_split_conditions_valid(c jsonb) returns boolean language sql immutable as $$
  select jsonb_typeof(c) = 'object'
     and (c - array['productCodes', 'modules', 'countries', 'categories']) = '{}'::jsonb
     and not exists (select 1 from jsonb_each(c) e where jsonb_typeof(e.value) <> 'array')
$$;

-- Règles versionnées. Une version est figée dès sa création : on en crée une nouvelle (même rule_key, version + 1) au lieu de la modifier.
-- Seuls active, activated_at et updated_by changent. Une version n'est jamais supprimée (historique).
-- La plateforme (IKA) n'a pas de règle : sa part est le solde.
create table if not exists ika_split_rules (
  id bigint generated always as identity primary key,
  rule_key text not null check (rule_key ~ '^[A-Z0-9_]{3,40}$'),
  version integer not null check (version >= 1),
  beneficiary text not null check (char_length(btrim(beneficiary)) between 1 and 80 and upper(btrim(beneficiary)) <> 'IKA'),
  kind text not null check (kind in ('PERCENT', 'FIXED')),
  bps integer check (bps is null or bps between 1 and 10000),               -- points de base : 1 = 0,01 %
  amount bigint check (amount is null or amount > 0),                       -- montant fixe, plus petite unité de la devise
  currency char(3) check (currency is null or currency ~ '^[A-Z]{3}$'),     -- devise du montant fixe
  priority integer not null default 0,
  cap bigint check (cap is null or cap >= 0),
  threshold bigint check (threshold is null or threshold >= 0),
  conditions jsonb not null default '{}'::jsonb check (ika_split_conditions_valid(conditions)),
  active boolean not null default false,
  activated_at timestamptz,
  created_by text,
  updated_by text,
  created_at timestamptz not null default now(),
  unique (rule_key, version),
  check (kind <> 'PERCENT' or (bps is not null and amount is null)),
  check (kind <> 'FIXED' or (amount is not null and currency is not null and bps is null))
);
-- Une seule version active par règle.
create unique index if not exists ika_split_rules_active_idx on ika_split_rules (rule_key) where active;

create or replace function ika_split_rules_guard() returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'ika_split_rules : une version de règle ne se supprime pas (créer une nouvelle version)';
  end if;
  if tg_op = 'TRUNCATE' then
    raise exception 'ika_split_rules : TRUNCATE refusé';
  end if;
  if (new.id, new.rule_key, new.version, new.beneficiary, new.kind, new.bps, new.amount, new.currency, new.priority, new.cap, new.threshold, new.conditions, new.created_at, new.created_by)
     is distinct from
     (old.id, old.rule_key, old.version, old.beneficiary, old.kind, old.bps, old.amount, old.currency, old.priority, old.cap, old.threshold, old.conditions, old.created_at, old.created_by) then
    raise exception 'ika_split_rules : une version de règle est figée (créer une nouvelle version)';
  end if;
  return new;
end $$;
drop trigger if exists ika_split_rules_no_edit on ika_split_rules;
create trigger ika_split_rules_no_edit before update or delete on ika_split_rules
  for each row execute function ika_split_rules_guard();
drop trigger if exists ika_split_rules_no_truncate on ika_split_rules;
create trigger ika_split_rules_no_truncate before truncate on ika_split_rules
  for each statement execute function ika_split_rules_guard();

-- Résultat figé d'une répartition, une seule par encaissement (idempotence en cas de webhook rejoué).
-- rules_snapshot est la COPIE des règles appliquées au moment de la transaction : modifier ou désactiver une règle ensuite n'a aucun effet.
-- En ajout seul : UPDATE, DELETE et TRUNCATE sont refusés. Aucune clé étrangère : la ligne doit survivre à la suppression du paiement.
create table if not exists ika_split_allocations (
  id bigint generated always as identity primary key,
  payment_id text not null,
  order_id text,
  amount bigint not null check (amount > 0),                 -- montant brut réparti, plus petite unité de la devise
  currency char(3) not null check (currency ~ '^[A-Z]{3}$'),
  context jsonb not null default '{}'::jsonb,                -- productCode, module, country, category utilisés pour les conditions
  rules_snapshot jsonb not null check (jsonb_typeof(rules_snapshot) = 'array'),
  result jsonb not null check (jsonb_typeof(result) = 'object'),   -- sortie de computeSplit : parts, solde, règles écartées
  platform_amount bigint not null check (platform_amount >= 0),
  created_at timestamptz not null default now()
);
create unique index if not exists ika_split_allocations_payment_idx on ika_split_allocations (payment_id);

create or replace function ika_split_allocations_guard() returns trigger language plpgsql as $$
begin
  raise exception 'ika_split_allocations est en ajout seul (opération % refusée)', tg_op;
end $$;
drop trigger if exists ika_split_allocations_no_change on ika_split_allocations;
create trigger ika_split_allocations_no_change before update or delete on ika_split_allocations
  for each row execute function ika_split_allocations_guard();
drop trigger if exists ika_split_allocations_no_truncate on ika_split_allocations;
create trigger ika_split_allocations_no_truncate before truncate on ika_split_allocations
  for each statement execute function ika_split_allocations_guard();
