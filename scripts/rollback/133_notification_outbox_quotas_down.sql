-- Retour arrière de 133_notification_outbox_quotas.sql.
-- Refus volontaire si des événements ou réservations de quota existent : aucune file ni preuve ne doit être effacée.
begin;
do $$
begin
  if exists (select 1 from ika_notification_outbox)
     or exists (select 1 from ika_notification_rate_limits) then
    raise exception 'Retour arrière refusé : la file ou les quotas notifications contiennent des données.';
  end if;
end $$;
drop table if exists ika_notification_rate_limits;
drop table if exists ika_notification_outbox;
delete from _migrations where name = '133_notification_outbox_quotas.sql';
commit;
