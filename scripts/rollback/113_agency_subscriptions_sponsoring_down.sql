-- Retour arrière de 113_agency_subscriptions_sponsoring.sql.
-- Refus de supprimer une souscription, un historique, une commande liée ou des impressions déjà comptabilisées.
begin;
do $$
begin
  if exists (select 1 from ika_agency_subscriptions) then
    raise exception 'Rollback 113 refusé : des souscriptions agence existent.';
  end if;
  if exists (select 1 from ika_agency_subscription_periods) then
    raise exception 'Rollback 113 refusé : des périodes achetées existent.';
  end if;
  if exists (select 1 from ika_agency_subscription_events) then
    raise exception 'Rollback 113 refusé : un historique de souscription existe.';
  end if;
  if exists (select 1 from ika_order_items where duration_months is not null) then
    raise exception 'Rollback 113 refusé : des lignes de commande portent une durée en mois.';
  end if;
  if exists (select 1 from ika_campaigns where sponsorship_order_id is not null or sponsored_placement is not null
             or impressions_count <> 0 or last_shown_at is not null) then
    raise exception 'Rollback 113 refusé : des campagnes utilisent le nouveau sponsoring ou ont des impressions.';
  end if;
  if exists (select 1 from ika_commercial_orders o join ika_order_items i on i.order_id = o.id
             where i.product_code in ('AGENCY_STANDARD','AGENCY_PROFESSIONNELLE','AGENCY_ENTREPRISE',
               'SPONSOR_CAMPAIGN_3D','SPONSOR_CAMPAIGN_7D','SPONSOR_CAMPAIGN_15D','SPONSOR_CAMPAIGN_30D')) then
    raise exception 'Rollback 113 refusé : des commandes utilisent les nouveaux produits TASK-016.';
  end if;
  if exists (select 1 from ika_agency_plans where active or benefits <> '{}'::jsonb or updated_by is not null) then
    raise exception 'Rollback 113 refusé : des formules agence ont été configurées.';
  end if;
  if exists (
    select 1
      from ika_commercial_products p
      join (values
        ('AGENCY_STANDARD', 5000::bigint, null::integer),
        ('AGENCY_PROFESSIONNELLE', 15000::bigint, null::integer),
        ('AGENCY_ENTREPRISE', 30000::bigint, null::integer),
        ('SPONSOR_CAMPAIGN_3D', 1000::bigint, 3),
        ('SPONSOR_CAMPAIGN_7D', 2000::bigint, 7),
        ('SPONSOR_CAMPAIGN_15D', 3500::bigint, 15),
        ('SPONSOR_CAMPAIGN_30D', 5000::bigint, 30)
      ) as expected(code, amount, duration_days) on expected.code = p.code
     where p.active or p.updated_by is not null or p.terms_version <> 1
        or p.amount <> expected.amount or p.duration_days is distinct from expected.duration_days
  ) then
    raise exception 'Rollback 113 refusé : un produit TASK-016 a été activé ou personnalisé.';
  end if;
end;
$$;

drop index if exists ika_campaigns_sponsored_rotation_idx;
drop index if exists ika_campaigns_sponsorship_order_uidx;
alter table ika_campaigns drop constraint if exists ika_campaigns_sponsored_context_check;
alter table ika_campaigns drop column if exists last_shown_at;
alter table ika_campaigns drop column if exists impressions_count;
alter table ika_campaigns drop column if exists sponsorship_order_id;
alter table ika_campaigns drop column if exists sponsored_category;
alter table ika_campaigns drop column if exists sponsored_neighborhood;
alter table ika_campaigns drop column if exists sponsored_city;
drop index if exists ika_commercial_orders_campaign_pending_uq;
alter table ika_campaigns drop column if exists sponsored_placement;

drop trigger if exists ika_agency_subscription_events_no_change on ika_agency_subscription_events;
drop trigger if exists ika_agency_subscription_events_no_truncate on ika_agency_subscription_events;
drop function if exists ika_agency_subscription_events_guard();
drop table if exists ika_agency_subscription_events;
drop table if exists ika_agency_subscription_periods;
drop table if exists ika_agency_subscriptions;
drop table if exists ika_agency_plans;
alter table ika_order_items drop column if exists duration_months;

delete from ika_commercial_products where code in (
  'AGENCY_STANDARD','AGENCY_PROFESSIONNELLE','AGENCY_ENTREPRISE',
  'SPONSOR_CAMPAIGN_3D','SPONSOR_CAMPAIGN_7D','SPONSOR_CAMPAIGN_15D','SPONSOR_CAMPAIGN_30D'
);
delete from _migrations where name = '113_agency_subscriptions_sponsoring.sql';
commit;
