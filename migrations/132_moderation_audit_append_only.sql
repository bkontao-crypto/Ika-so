-- TASK-025 : garantir au niveau PostgreSQL le caractère append-only du journal E09.
-- Les écritures INSERT restent autorisées ; UPDATE, DELETE et TRUNCATE sont refusés.
create or replace function ika_moderation_audit_guard() returns trigger
language plpgsql
as $$
begin
  raise exception 'ika_moderation_audit est en ajout seul (opération % refusée)', tg_op;
end;
$$;

drop trigger if exists ika_moderation_audit_no_change on ika_moderation_audit;
create trigger ika_moderation_audit_no_change
  before update or delete on ika_moderation_audit
  for each row execute function ika_moderation_audit_guard();

drop trigger if exists ika_moderation_audit_no_truncate on ika_moderation_audit;
create trigger ika_moderation_audit_no_truncate
  before truncate on ika_moderation_audit
  for each statement execute function ika_moderation_audit_guard();
