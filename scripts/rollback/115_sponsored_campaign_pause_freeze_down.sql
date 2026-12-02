-- Retour arrière de 115_sponsored_campaign_pause_freeze.sql.
-- Refuse de supprimer les données de pause déjà enregistrées.
begin;
do $$
begin
  if exists (select 1 from ika_campaigns where pause_started_at is not null or paused_duration_ms > 0) then
    raise exception 'Rollback 115 refusé : des campagnes possèdent un historique de pause.';
  end if;
end;
$$;
alter table ika_campaigns drop column if exists paused_duration_ms;
alter table ika_campaigns drop column if exists pause_started_at;
delete from _migrations where name = '115_sponsored_campaign_pause_freeze.sql';
commit;
