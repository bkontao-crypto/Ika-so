-- Retour arrière de la migration 107. ATTENTION : supprime les règles de répartition et les répartitions enregistrées (les exporter avant).
-- Ni le journal financier ni les paiements ne sont touchés. À lancer AVANT le retour arrière de la 106 (ordre du plus récent au plus ancien).
begin;
drop trigger if exists ika_split_allocations_no_change on ika_split_allocations;
drop trigger if exists ika_split_allocations_no_truncate on ika_split_allocations;
drop table if exists ika_split_allocations;
drop function if exists ika_split_allocations_guard();
drop trigger if exists ika_split_rules_no_edit on ika_split_rules;
drop trigger if exists ika_split_rules_no_truncate on ika_split_rules;
drop table if exists ika_split_rules;
drop function if exists ika_split_rules_guard();
drop function if exists ika_split_conditions_valid(jsonb);
delete from _migrations where name = '107_repartition_revenus.sql';
commit;
