-- Retour arrière de 121_moderation_audit_append_only.sql.
-- Retire uniquement les protections ajoutées par la migration 121.

begin;
drop trigger if exists ika_moderation_audit_no_change on ika_moderation_audit;
drop trigger if exists ika_moderation_audit_no_truncate on ika_moderation_audit;
drop function if exists ika_moderation_audit_guard();
delete from _migrations where name = '121_moderation_audit_append_only.sql';
commit;
