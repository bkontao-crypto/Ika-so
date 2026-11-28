-- Retour arrière de la migration 100. ATTENTION : supprime les commandes, leurs lignes et leur historique (les exporter avant),
-- ainsi que les colonnes ika_payments.order_id et ika_payments.currency (la devise des paiements redevient implicite : XOF).
-- Le code (server/lib/orders.js, server/services/orders.js) doit être retiré ou rétabli à la version précédente.
begin;
drop index if exists ika_payments_order_idx;
alter table ika_payments drop column if exists order_id;
alter table ika_payments drop column if exists currency;
drop table if exists ika_order_events;
drop table if exists ika_order_items;
drop table if exists ika_commercial_orders;
delete from _migrations where name = '100_commandes.sql';
commit;
