-- TASK-050 : socle additif du cycle de soumission, modération et recours des campagnes publicitaires.
-- Aucun statut de campagne existante, produit, tarif, commande ou paiement n'est modifié.
-- Les campagnes et produits restent dans leur état actuel ; aucune activation commerciale n'est déclenchée.
-- Retour arrière : scripts/rollback/135_campaign_moderation_workflow_down.sql

create table if not exists ika_campaign_moderation_cases (
  id uuid primary key default gen_random_uuid(),
  campaign_id text not null references ika_campaigns(id) on delete restrict,
  revision integer not null default 1 check (revision > 0),
  status text not null default 'SUBMITTED'
    check (status in (
      'SUBMITTED', 'IN_REVIEW', 'APPROVED', 'REJECTED', 'CHANGES_REQUESTED',
      'APPEALED', 'APPEAL_ACCEPTED', 'APPEAL_REJECTED', 'APPEAL_CHANGES_REQUESTED', 'ESCALATED'
    )),
  submitted_by text not null,
  submitted_at timestamptz not null default now(),
  reviewer_id text,
  review_started_at timestamptz,
  decision text check (decision is null or decision in ('APPROVED', 'REJECTED', 'CHANGES_REQUESTED')),
  decision_reason text not null default '' check (char_length(decision_reason) <= 2000),
  decided_at timestamptz,
  appeal_submitted_by text,
  appeal_submitted_at timestamptz,
  appeal_reason text not null default '' check (char_length(appeal_reason) <= 2000),
  appeal_reviewer_id text,
  appeal_decision text check (appeal_decision is null or appeal_decision in ('ACCEPTED', 'REJECTED', 'CHANGES_REQUESTED')),
  appeal_decided_at timestamptz,
  appeal_decision_reason text not null default '' check (char_length(appeal_decision_reason) <= 2000),
  appeal_due_at timestamptz,
  escalated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (campaign_id, revision),
  check (reviewer_id is null or review_started_at is not null),
  check ((decision is null) = (decided_at is null)),
  check (decision is null or (reviewer_id is not null and decided_at is not null)),
  check (status not in ('SUBMITTED', 'IN_REVIEW') or decision is null),
  check (status <> 'IN_REVIEW' or (reviewer_id is not null and review_started_at is not null)),
  check (status not in ('APPROVED', 'REJECTED', 'CHANGES_REQUESTED') or decision = status),
  check (status not in ('REJECTED', 'CHANGES_REQUESTED') or nullif(btrim(decision_reason), '') is not null),
  check (status not in ('APPEALED', 'APPEAL_ACCEPTED', 'APPEAL_REJECTED', 'APPEAL_CHANGES_REQUESTED', 'ESCALATED') or decision = 'REJECTED'),
  check (appeal_reviewer_id is null or appeal_submitted_at is not null),
  check ((appeal_decision is null) = (appeal_decided_at is null)),
  check (appeal_decision is null or appeal_reviewer_id is not null),
  check (appeal_decided_at is null or appeal_reviewer_id is not null),
  check (appeal_reviewer_id is null or reviewer_id is null or appeal_reviewer_id <> reviewer_id),
  check (status not in ('APPEALED', 'APPEAL_ACCEPTED', 'APPEAL_REJECTED', 'APPEAL_CHANGES_REQUESTED', 'ESCALATED')
    or (appeal_submitted_by is not null and appeal_submitted_at is not null
      and nullif(btrim(appeal_reason), '') is not null)),
  check (status not in ('APPEAL_ACCEPTED', 'APPEAL_REJECTED', 'APPEAL_CHANGES_REQUESTED')
    or (appeal_reviewer_id is not null and appeal_decided_at is not null and appeal_decision is not null
      and nullif(btrim(appeal_decision_reason), '') is not null)),
  check (status <> 'APPEAL_ACCEPTED' or appeal_decision = 'ACCEPTED'),
  check (status <> 'APPEAL_REJECTED' or appeal_decision = 'REJECTED'),
  check (status <> 'APPEAL_CHANGES_REQUESTED' or appeal_decision = 'CHANGES_REQUESTED'),
  check (status <> 'ESCALATED' or escalated_at is not null)
);

comment on table ika_campaign_moderation_cases is
  'Dossiers versionnés de soumission et de modération des campagnes SPONSORED. Un dossier par révision ; les décisions sont historisées dans ika_campaign_moderation_events.';
comment on column ika_campaign_moderation_cases.appeal_due_at is
  'Échéance cible du recours, calculée par le trigger à 48 heures calendaires de la soumission du recours.';
comment on column ika_campaign_moderation_cases.appeal_reviewer_id is
  'Identifiant du modérateur du recours ; doit être différent du reviewer_id initial. Identifiant conservé sans FK pour préserver la trace historique.';

create unique index if not exists ika_campaign_moderation_cases_one_open_uq
  on ika_campaign_moderation_cases(campaign_id)
  where status in ('SUBMITTED', 'IN_REVIEW', 'APPEALED', 'ESCALATED');
create index if not exists ika_campaign_moderation_cases_review_queue_idx
  on ika_campaign_moderation_cases(status, submitted_at, id)
  where status in ('SUBMITTED', 'IN_REVIEW');
create index if not exists ika_campaign_moderation_cases_appeal_due_idx
  on ika_campaign_moderation_cases(status, appeal_due_at, id)
  where status in ('APPEALED', 'ESCALATED');
create index if not exists ika_campaign_moderation_cases_history_idx
  on ika_campaign_moderation_cases(campaign_id, revision desc);

-- Les identifiants d'acteurs sont conservés comme texte sans FK : la suppression ultérieure d'un compte
-- ne doit pas effacer ni invalider la piste d'audit. Les autorisations restent contrôlées par le service.
create table if not exists ika_campaign_moderation_events (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references ika_campaign_moderation_cases(id) on delete restrict,
  actor_id text,
  event_type text not null check (event_type in (
    'SUBMITTED', 'REVIEW_STARTED', 'APPROVED', 'REJECTED', 'CHANGES_REQUESTED',
    'RESUBMITTED', 'APPEALED', 'APPEAL_ACCEPTED', 'APPEAL_REJECTED',
    'ESCALATED', 'APPEAL_CHANGES_REQUESTED', 'SUSPENDED', 'REOPENED'
  )),
  reason text not null default '' check (char_length(reason) <= 2000),
  details jsonb not null default '{}'::jsonb check (jsonb_typeof(details) = 'object'),
  created_at timestamptz not null default now()
);
create index if not exists ika_campaign_moderation_events_case_idx
  on ika_campaign_moderation_events(case_id, created_at, id);
create index if not exists ika_campaign_moderation_events_type_idx
  on ika_campaign_moderation_events(event_type, created_at desc);

-- Validation serveur SQL : ce cycle ne concerne que les campagnes publicitaires SPONSORED.
-- Le trigger recalcule aussi l'échéance du recours ; une valeur fournie par le client ne peut pas la falsifier.
create or replace function ika_campaign_moderation_cases_guard_fn() returns trigger
language plpgsql as $$
declare
  campaign_kind text;
begin
  if tg_op = 'INSERT' then
    select kind into campaign_kind from ika_campaigns where id = new.campaign_id;
    if campaign_kind is distinct from 'SPONSORED' then
      raise exception 'La modération publicitaire ne concerne que les campagnes SPONSORED.';
    end if;
  elsif new.campaign_id is distinct from old.campaign_id then
    select kind into campaign_kind from ika_campaigns where id = new.campaign_id;
    if campaign_kind is distinct from 'SPONSORED' then
      raise exception 'La modération publicitaire ne concerne que les campagnes SPONSORED.';
    end if;
  end if;

  if new.appeal_submitted_at is null then
    new.appeal_due_at := null;
  else
    new.appeal_due_at := new.appeal_submitted_at + interval '48 hours';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists ika_campaign_moderation_cases_guard on ika_campaign_moderation_cases;
create trigger ika_campaign_moderation_cases_guard
  before insert or update on ika_campaign_moderation_cases
  for each row execute function ika_campaign_moderation_cases_guard_fn();

-- Historique append-only : aucune modification, suppression ou troncature.
create or replace function ika_campaign_moderation_events_guard_fn() returns trigger
language plpgsql as $$
begin
  raise exception 'ika_campaign_moderation_events est un journal append-only (opération % refusée)', tg_op;
end;
$$;

drop trigger if exists ika_campaign_moderation_events_no_change on ika_campaign_moderation_events;
create trigger ika_campaign_moderation_events_no_change
  before update or delete on ika_campaign_moderation_events
  for each row execute function ika_campaign_moderation_events_guard_fn();
drop trigger if exists ika_campaign_moderation_events_no_truncate on ika_campaign_moderation_events;
create trigger ika_campaign_moderation_events_no_truncate
  before truncate on ika_campaign_moderation_events
  for each statement execute function ika_campaign_moderation_events_guard_fn();
