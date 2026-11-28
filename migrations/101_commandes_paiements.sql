-- Système économique, Phase 2 (suite de la migration 100) : statuts du §17.2 du cahier d'ordonnance (v1.0 du 28/11/2026),
-- référence lisible, suivi de la commande et raccord complet aux paiements et factures existants.
-- Migration ADDITIVE et relançable. La migration 100 n'est pas modifiée (elle a pu être appliquée).
--   * statuts : la proposition provisoire de la 100 (PENDING_PAYMENT, FULFILLED) est convertie vers le §17.2 (PENDING, ACTIVATED) ;
--   * ika_payments : `offer_code` devient facultatif pour les seuls paiements de commande (contrôle de forme), `kind` accepte 'ORDER' ;
--   * ika_invoices : devise (XOF pour l'historique) et commande liée.
-- Aucune commande, aucun produit, aucun module n'est activé ici. Retour arrière : scripts/rollback/101_commandes_paiements_down.sql

create sequence if not exists ika_order_seq;

alter table ika_commercial_orders add column if not exists reference text;
alter table ika_commercial_orders add column if not exists module_code text references ika_monetization_modules (code);
alter table ika_commercial_orders add column if not exists terms_version integer not null default 0 check (terms_version >= 0);
alter table ika_commercial_orders add column if not exists terms_accepted_at timestamptz;
alter table ika_commercial_orders add column if not exists target_type text check (target_type is null or target_type ~ '^[a-z_]{2,30}$');
alter table ika_commercial_orders add column if not exists target_id text;
alter table ika_commercial_orders add column if not exists payment_id text;
alter table ika_commercial_orders add column if not exists previous_status text;
alter table ika_commercial_orders add column if not exists refund_reason text;
alter table ika_commercial_orders add column if not exists paid_at timestamptz;
alter table ika_commercial_orders add column if not exists activated_at timestamptz;
alter table ika_commercial_orders add column if not exists expires_at timestamptz;
alter table ika_commercial_orders add column if not exists cancelled_at timestamptz;
alter table ika_commercial_orders add column if not exists refunded_at timestamptz;

-- Commandes éventuellement créées sous la 100 : référence et module complétés, statuts convertis.
update ika_commercial_orders set reference = 'CMD-' || to_char(created_at, 'YYYY') || '-' || lpad(nextval('ika_order_seq')::text, 6, '0') where reference is null;
update ika_commercial_orders o set module_code = i.module_code
  from (select distinct on (order_id) order_id, module_code from ika_order_items order by order_id, id) i
  where i.order_id = o.id and o.module_code is null;
alter table ika_commercial_orders drop constraint if exists ika_commercial_orders_status_check;
update ika_commercial_orders set status = 'PENDING' where status = 'PENDING_PAYMENT';
update ika_commercial_orders set status = 'ACTIVATED' where status = 'FULFILLED';
alter table ika_commercial_orders add constraint ika_commercial_orders_status_check
  check (status in ('DRAFT', 'PENDING', 'PAYMENT_INITIATED', 'PAID', 'FAILED', 'CANCELLED', 'REFUND_REQUESTED', 'REFUNDED', 'ACTIVATED', 'EXPIRED'));
alter table ika_commercial_orders alter column reference set not null;
create unique index if not exists ika_commercial_orders_reference_idx on ika_commercial_orders (reference);

-- Raccord aux paiements existants (order_id et currency viennent de la 100).
alter table ika_payments alter column offer_code drop not null;
alter table ika_payments drop constraint if exists ika_payments_kind_check;
alter table ika_payments add constraint ika_payments_kind_check check (kind in ('BOOST', 'PREMIUM', 'ORDER'));
alter table ika_payments drop constraint if exists ika_payments_order_shape_check;
alter table ika_payments add constraint ika_payments_order_shape_check
  check ((kind = 'ORDER' and order_id is not null) or (kind <> 'ORDER' and offer_code is not null));

alter table ika_commercial_orders drop constraint if exists ika_commercial_orders_payment_fk;
alter table ika_commercial_orders add constraint ika_commercial_orders_payment_fk foreign key (payment_id) references ika_payments (id) on delete set null;

alter table ika_invoices add column if not exists currency char(3) not null default 'XOF';
alter table ika_invoices add column if not exists order_id text references ika_commercial_orders (id) on delete set null;
