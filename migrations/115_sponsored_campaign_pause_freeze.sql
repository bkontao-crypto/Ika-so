-- TASK-016 correction : suspension contractuelle du temps des campagnes sponsorisées.
-- Migration additive ; aucun historique existant n'est reconstitué artificiellement.
alter table ika_campaigns
  add column if not exists pause_started_at timestamptz;

alter table ika_campaigns
  add column if not exists paused_duration_ms bigint not null default 0
  check (paused_duration_ms >= 0);

comment on column ika_campaigns.pause_started_at is
  'Début de la pause en cours d''une campagne sponsorisée payée ; null hors pause suivie.';
comment on column ika_campaigns.paused_duration_ms is
  'Durée cumulée des pauses enregistrées en millisecondes pour une campagne sponsorisée payée.';
