-- Retour arrière de 123_notification_wallet.sql.
-- Refus volontaire si des paiements ou mouvements existent : ne pas détruire un solde ou une preuve financière.
begin;
do $$
begin
  if exists (select 1 from ika_payments where kind = 'NOTIFICATION_CREDIT')
     or exists (select 1 from ika_notification_wallet_ledger)
     or exists (select 1 from ika_notification_reservations) then
    raise exception 'Retour arrière refusé : le portefeuille notifications contient des paiements ou des mouvements.';
  end if;
end $$;
drop table if exists ika_notification_reservations;
drop table if exists ika_notification_wallet_ledger;
drop table if exists ika_notification_prices;
drop table if exists ika_notification_wallets;
drop function if exists ika_notification_ledger_guard();
alter table ika_payments drop constraint if exists ika_payments_order_shape_check;
alter table ika_payments drop constraint if exists ika_payments_kind_check;
alter table ika_payments add constraint ika_payments_kind_check check (kind in ('BOOST', 'PREMIUM', 'ORDER'));
alter table ika_payments add constraint ika_payments_order_shape_check
  check ((kind = 'ORDER' and order_id is not null) or (kind <> 'ORDER' and offer_code is not null));
alter table ika_payments drop column if exists notification_credit_xof;
delete from _migrations where name = '123_notification_wallet.sql';
commit;
