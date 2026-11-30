-- Retour arrière de la migration 108 : retire le type de bénéficiaire des règles (la valeur est perdue : l'exporter avant si des règles existent)
-- et remet la fonction de garde de la 107. À lancer AVANT le retour arrière de la 107 (ordre du plus récent au plus ancien).
-- Les écritures déjécrites au journal (origine SPLIT) ne sont pas touchées : le journal est en ajout seul.
begin;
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
alter table if exists ika_split_rules drop column if exists beneficiary_type;
delete from _migrations where name = '108_repartition_type_beneficiaire.sql';
commit;
