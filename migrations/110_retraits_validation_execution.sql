-- Phase 5, lot 5, étape 2 (TASK-014) : validation, exécution MANUELLE et écriture PAYOUT liée (cahier d'ordonnance §19, §20.1, §26).
-- Migration ADDITIVE : colonnes facultatives sur ika_payout_requests (migration 109) et sur ika_financial_entries (migration 106), contraintes
-- et index uniques. Aucune donnée existante modifiée, aucune écriture insérée, aucun réglage inséré ici.
-- RÈGLE ABSOLUE (§3.4) : rien n'est actif après cette migration. Le mode manuel a son propre interrupteur : réglage « payout_manual » de
-- ika_superadmin_settings ; absent = coupé. Il ne s'ouvre que si l'interrupteur général « payouts » est ouvert aussi.
-- Unicité garantie par la base, pas seulement par le code : chaque écriture liée à une demande porte un rang unique pour cette demande.
--   rang 1 = versement (PAYOUT, montant négatif, sans lien) ; rang 2 = reprise après un échec constaté (PAYOUT, montant positif, liée par
--   reverses_id au versement) ; rang 3 = frais du fournisseur absorbés par IKA SÔ (PROVIDER_FEE, montant négatif, bénéficiaire « IKA »).
--   Une demande produit donc au plus un versement, une reprise et une écriture de frais ; un rejeu ou un double clic échoue sur l'index unique.
-- Séparation des tâches : la seconde validation ne peut pas être donnée par la personne qui a donné la première (contrainte de la base).
-- Référence de transaction : unique par opérateur et par nature (essai ou réel), sans tenir compte de la casse.
-- Pas de clé étrangère depuis le journal vers les demandes : comme le reste du journal, l'écriture doit survivre à la suppression de la demande.
-- Relançable sans effet (add column if not exists / drop constraint if exists / create index if not exists).
-- Retour arrière : scripts/rollback/110_retraits_validation_execution_down.sql (à lancer AVANT celui de la 109).

alter table ika_payout_requests add column if not exists second_required boolean not null default false;
alter table ika_payout_requests add column if not exists approved_by text;
alter table ika_payout_requests add column if not exists approved_at timestamptz;
alter table ika_payout_requests add column if not exists second_approved_by text;
alter table ika_payout_requests add column if not exists second_approved_at timestamptz;
alter table ika_payout_requests add column if not exists decision_note text not null default '';
alter table ika_payout_requests add column if not exists payment_reference text;
alter table ika_payout_requests add column if not exists fee bigint not null default 0;
alter table ika_payout_requests add column if not exists paid_by text;
alter table ika_payout_requests add column if not exists paid_at timestamptz;
alter table ika_payout_requests add column if not exists failed_by text;
alter table ika_payout_requests add column if not exists failed_at timestamptz;

alter table ika_payout_requests drop constraint if exists ika_payout_requests_note_len;
alter table ika_payout_requests add constraint ika_payout_requests_note_len check (char_length(decision_note) <= 500);

alter table ika_payout_requests drop constraint if exists ika_payout_requests_fee_sign;
alter table ika_payout_requests add constraint ika_payout_requests_fee_sign check (fee >= 0);

alter table ika_payout_requests drop constraint if exists ika_payout_requests_reference_len;
alter table ika_payout_requests add constraint ika_payout_requests_reference_len
  check (payment_reference is null or char_length(payment_reference) between 4 and 80);

alter table ika_payout_requests drop constraint if exists ika_payout_requests_two_people;
alter table ika_payout_requests add constraint ika_payout_requests_two_people
  check (second_approved_by is null or (approved_by is not null and second_approved_by <> approved_by));

alter table ika_payout_requests drop constraint if exists ika_payout_requests_paid;
alter table ika_payout_requests add constraint ika_payout_requests_paid
  check (status <> 'PAID' or (payment_reference is not null and paid_by is not null and paid_at is not null and approved_by is not null
    and (not second_required or second_approved_by is not null)));

create unique index if not exists ika_payout_requests_reference_idx on ika_payout_requests (operator, test, lower(payment_reference))
  where payment_reference is not null;

alter table ika_financial_entries add column if not exists payout_request_id text;
alter table ika_financial_entries add column if not exists payout_seq integer;

alter table ika_financial_entries drop constraint if exists ika_financial_entries_payout_pair;
alter table ika_financial_entries add constraint ika_financial_entries_payout_pair
  check ((payout_request_id is null) = (payout_seq is null));

alter table ika_financial_entries drop constraint if exists ika_financial_entries_payout_kind;
alter table ika_financial_entries add constraint ika_financial_entries_payout_kind
  check (payout_request_id is null or (origin = 'PAYOUT' and (
    (payout_seq in (1, 2) and entry_type = 'PAYOUT') or (payout_seq = 3 and entry_type = 'PROVIDER_FEE'))));

alter table ika_financial_entries drop constraint if exists ika_financial_entries_payout_sign;
alter table ika_financial_entries add constraint ika_financial_entries_payout_sign
  check (payout_seq is null or (
    (payout_seq = 1 and amount < 0 and reverses_id is null) or
    (payout_seq = 2 and amount > 0 and reverses_id is not null and justification is not null) or
    (payout_seq = 3 and amount < 0 and reverses_id is null)));

create unique index if not exists ika_financial_entries_payout_idx on ika_financial_entries (payout_request_id, payout_seq)
  where payout_request_id is not null;
