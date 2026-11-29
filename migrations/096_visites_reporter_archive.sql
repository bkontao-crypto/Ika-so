-- 096 : planning des visites. Nouveau statut RESCHEDULED (créneau reporté par l'annonceur, en attente de la réponse du visiteur),
-- mémoire de l'ancien créneau, et archivage par chacune des deux personnes (l'une archive sans faire disparaître la visite chez l'autre).
alter table ika_visit_requests drop constraint if exists ika_visit_requests_status_check;
alter table ika_visit_requests add constraint ika_visit_requests_status_check
  check (status in ('PENDING', 'ACCEPTED', 'DECLINED', 'CANCELLED', 'RESCHEDULED'));
alter table ika_visit_requests add column if not exists previous_proposed_at timestamptz;
alter table ika_visit_requests add column if not exists owner_archived_at timestamptz;
alter table ika_visit_requests add column if not exists requester_archived_at timestamptz;
