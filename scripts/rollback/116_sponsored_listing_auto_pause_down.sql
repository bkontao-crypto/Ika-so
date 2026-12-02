-- Retour arrière 116 : refuse si l'historique d'automatisation est utilisé.
-- Transaction : le refus ou une erreur conserve intégralement le schéma et l'historique.
begin;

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
delete from _migrations where name = '116_sponsored_listing_auto_pause.sql';

commit;
