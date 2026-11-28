-- Retour arrière de la migration 101 (à exécuter AVANT celui de la 100). Refusé s'il existe des paiements de commandes
-- (kind = 'ORDER') : ils doivent être conservés. Les statuts du §17.2 sont reconvertis vers ceux de la migration 100.
begin;
do $$ begin
  if exists (select 1 from ika_payments where kind = 'ORDER') then
    raise exception 'Des paiements de commandes existent : retour arrière refusé (exporter et décider d''abord).';
  end if;
end $$;
alter table ika_invoices drop column if exists order_id;
alter table ika_invoices drop column if exists currency;
alter table ika_commercial_orders drop constraint if exists ika_commercial_orders_payment_fk;
alter table ika_payments drop constraint if exists ika_payments_order_shape_check;
alter table ika_payments drop constraint if exists ika_payments_kind_check;
alter table ika_payments add constraint ika_payments_kind_check check (kind in ('BOOST', 'PREMIUM'));
alter table ika_payments alter column offer_code set not null;
alter table ika_commercial_orders drop constraint if exists ika_commercial_orders_status_check;
update ika_commercial_orders set status = 'PENDING_PAYMENT' where status in ('PENDING', 'PAYMENT_INITIATED');
update ika_commercial_orders set status = 'FULFILLED' where status = 'ACTIVATED';
update ika_commercial_orders set status = 'PAID' where status = 'REFUND_REQUESTED';
alter table ika_commercial_orders add constraint ika_commercial_orders_status_check
  check (status in ('DRAFT', 'PENDING_PAYMENT', 'PAID', 'FULFILLED', 'CANCELLED', 'EXPIRED', 'FAILED', 'REFUNDED'));
drop index if exists ika_commercial_orders_reference_idx;
alter table ika_commercial_orders
  drop column if exists reference, drop column if exists module_code, drop column if exists terms_version, drop column if exists terms_accepted_at,
  drop column if exists target_type, drop column if exists target_id, drop column if exists payment_id, drop column if exists previous_status,
  drop column if exists refund_reason, drop column if exists paid_at, drop column if exists activated_at, drop column if exists expires_at,
  drop column if exists cancelled_at, drop column if exists refunded_at;
drop sequence if exists ika_order_seq;
delete from _migrations where name = '101_commandes_paiements.sql';
commit;
