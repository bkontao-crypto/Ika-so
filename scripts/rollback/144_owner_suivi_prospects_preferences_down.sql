-- Retour arrière de la migration 144. Efface les dates de relance, le lien prospect -> compte et les préférences enregistrées.
begin;
drop table if exists ika_staff_preferences;
drop index if exists ika_crm_pipeline_follow_up_idx;
drop index if exists ika_crm_pipeline_user_idx;
alter table ika_crm_pipeline drop column if exists user_id;
alter table ika_crm_pipeline drop column if exists follow_up_at;
delete from _migrations where name = '144_owner_suivi_prospects_preferences.sql';
commit;
