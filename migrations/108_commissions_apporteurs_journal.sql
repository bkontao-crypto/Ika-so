-- Phase 5, lot 4, étape 2 (TASK-012) : commissions des apporteurs écrites au journal financier à la validation (cahier d'ordonnance §20).
-- Migration ADDITIVE : deux colonnes facultatives ajoutées à ika_financial_entries, trois contraintes et un index unique. Aucune donnée
-- existante modifiée (les lignes existantes ont ces colonnes vides, toutes les contraintes les acceptent). Aucune écriture insérée ici.
-- RÈGLE ABSOLUE : rien n'est actif après cette migration. Interrupteur dédié : réglage « referral_journal » de ika_superadmin_settings ;
-- absent = désactivé (aucune ligne insérée ici).
-- Unicité (garantie par la base, pas seulement par le code) : chaque écriture d'une commission porte un rang (1, 2, 3…) unique pour cette
-- commission. Rang impair = versement au solde (montant positif, sans lien) ; rang pair = reprise (montant négatif, liée par reverses_id).
-- Le solde d'une commission dans le journal vaut donc toujours 0 ou son montant : un double clic ou un rejeu échoue sur l'index unique.
-- Pas de clé étrangère vers ika_referral_commissions : comme le reste du journal, l'écriture doit survivre à la suppression de la commission.
-- Relançable sans effet (if not exists / drop constraint if exists).
-- Retour arrière : scripts/rollback/108_commissions_apporteurs_journal_down.sql (à lancer AVANT celui de la 107).

alter table ika_financial_entries add column if not exists referral_commission_id text;
alter table ika_financial_entries add column if not exists referral_seq integer;

alter table ika_financial_entries drop constraint if exists ika_financial_entries_referral_pair;
alter table ika_financial_entries add constraint ika_financial_entries_referral_pair
  check ((referral_commission_id is null) = (referral_seq is null));

alter table ika_financial_entries drop constraint if exists ika_financial_entries_referral_kind;
alter table ika_financial_entries add constraint ika_financial_entries_referral_kind
  check (referral_commission_id is null or (entry_type = 'PARTNER_COMMISSION' and origin = 'REFERRAL'));

alter table ika_financial_entries drop constraint if exists ika_financial_entries_referral_sign;
alter table ika_financial_entries add constraint ika_financial_entries_referral_sign
  check (referral_seq is null or (referral_seq >= 1 and (
    (referral_seq % 2 = 1 and amount > 0 and reverses_id is null) or
    (referral_seq % 2 = 0 and amount < 0 and reverses_id is not null))));

create unique index if not exists ika_financial_entries_referral_idx on ika_financial_entries (referral_commission_id, referral_seq)
  where referral_commission_id is not null;
