-- Retour arrière 116 : refuse si l'historique d'automatisation est utilisé.
do $$
begin
  if exists (select 1 from ika_campaign_automation_events) then
    raise exception 'Rollback 116 refusé : l''historique des pauses automatiques doit être conservé.';
  end if;
  if exists (select 1 from ika_campaigns where pause_reason <> 'MANUAL') then
    raise exception 'Rollback 116 refusé : des campagnes portent une cause de pause automatique.';
  end if;
end $$;

drop table if exists ika_campaign_automation_events;
alter table ika_campaigns drop column if exists pause_reason;
