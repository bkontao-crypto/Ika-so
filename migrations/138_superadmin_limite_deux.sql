-- Deux Superadmin au plus : un compte ne peut plus devenir (ou rester après retrait de son emplacement)
-- SUPERADMIN sans emplacement. L'index unique de la migration 093 limite les emplacements à deux.
-- Additive : aucune donnée modifiée. Un éventuel surplus historique reste en place et modifiable.
-- Retour arrière : scripts/rollback/138_superadmin_limite_deux_down.sql
create or replace function ika_superadmin_emplacement_requis() returns trigger language plpgsql as $$
begin
  if new.staff_role = 'SUPERADMIN' and new.superadmin_slot is null
     and (tg_op = 'INSERT' or old.staff_role is distinct from 'SUPERADMIN' or old.superadmin_slot is not null) then
    raise exception 'Un Superadmin doit occuper l''emplacement PRINCIPAL ou SECONDARY.'
      using errcode = 'check_violation', constraint = 'ika_profiles_superadmin_limite';
  end if;
  return new;
end $$;
drop trigger if exists ika_profiles_superadmin_limite on ika_profiles;
create trigger ika_profiles_superadmin_limite before insert or update of staff_role, superadmin_slot on ika_profiles
  for each row execute function ika_superadmin_emplacement_requis();
