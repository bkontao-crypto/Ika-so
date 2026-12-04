-- Retour arrière de 132_moderation_audit_append_only.sql.
-- Retire uniquement les garde-fous ; ne supprime ni la table ni les lignes d'audit.
begin;
drop trigger if exists ika_moderation_audit_no_change on ika_moderation_audit;
drop trigger if exists ika_moderation_audit_no_truncate on ika_moderation_audit;
drop function if exists ika_moderation_audit_guard();
delete from _migrations where name = '132_moderation_audit_append_only.sql';
commit;
