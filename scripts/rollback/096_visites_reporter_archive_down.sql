-- Retour arrière de la migration 096 (planning des visites : report, archivage par personne).
-- Les visites au statut RESCHEDULED redeviennent PENDING sur leur créneau d'origine (previous_proposed_at) : aucune visite n'est supprimée.
-- ATTENTION : les dates d'archivage (owner_archived_at, requester_archived_at) et le créneau précédent sont perdus (les exporter avant si besoin).
-- Le code (server/services/visit-planning.js, public/js/components/visit-planner.js) doit être rétabli à la version précédente.
begin;
update ika_visit_requests set proposed_at = coalesce(previous_proposed_at, proposed_at), status = 'PENDING' where status = 'RESCHEDULED';
alter table ika_visit_requests drop constraint if exists ika_visit_requests_status_check;
alter table ika_visit_requests add constraint ika_visit_requests_status_check check (status in ('PENDING', 'ACCEPTED', 'DECLINED', 'CANCELLED'));
alter table ika_visit_requests drop column if exists requester_archived_at, drop column if exists owner_archived_at, drop column if exists previous_proposed_at;
delete from _migrations where name = '096_visites_reporter_archive.sql';
commit;
