-- Phase 5, lot 3, étape 3 : type de bénéficiaire d'une règle de répartition (décision du propriétaire du 2026-11-30).
-- Il détermine le type d'écriture des parts dans le journal financier : PARTNER -> PARTNER_COMMISSION, AGENCY -> AGENCY_COMMISSION, THIRD_PARTY -> THIRD_PARTY_DUE.
-- Migration ADDITIVE : une colonne avec valeur par défaut sur une table de la 107 (vide tant qu'aucune règle n'est créée). Rien n'est activé.
-- La fonction de garde est remplacée pour que le type soit figé comme le reste d'une version de règle.
-- Relançable sans effet (add column if not exists / create or replace).
-- Retour arrière : scripts/rollback/108_repartition_type_beneficiaire_down.sql (à lancer AVANT celui de la 107)
alter table ika_split_rules add column if not exists beneficiary_type text not null default 'THIRD_PARTY'
  check (beneficiary_type in ('PARTNER', 'AGENCY', 'THIRD_PARTY'));

create or replace function ika_split_rules_guard() returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'ika_split_rules : une version de règle ne se supprime pas (créer une nouvelle version)';
  end if;
  if tg_op = 'TRUNCATE' then
    raise exception 'ika_split_rules : TRUNCATE refusé';
  end if;
  if (new.id, new.rule_key, new.version, new.beneficiary, new.beneficiary_type, new.kind, new.bps, new.amount, new.currency, new.priority, new.cap, new.threshold, new.conditions, new.created_at, new.created_by)
     is distinct from
     (old.id, old.rule_key, old.version, old.beneficiary, old.beneficiary_type, old.kind, old.bps, old.amount, old.currency, old.priority, old.cap, old.threshold, old.conditions, old.created_at, old.created_by) then
    raise exception 'ika_split_rules : une version de règle est figée (créer une nouvelle version)';
  end if;
  return new;
end $$;
