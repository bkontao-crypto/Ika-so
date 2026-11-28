-- Système économique, Phase 2 : commandes commerciales (photographie du prix et des conditions) et raccord des paiements.
-- Migration ADDITIVE : tables nouvelles ; ika_payments reçoit deux colonnes nullables / avec défaut (historique inchangé).
-- Aucun produit ni module n'est activé ici. Relançable sans effet (if not exists).
-- Statuts de commande : PROPOSITION de l'agent, à valider par le propriétaire face au §17.2 du cahier (voir server/lib/orders.js).
-- Retour arrière : scripts/rollback/100_commandes_down.sql

create table if not exists ika_commercial_orders (
  id text primary key,
  user_id text not null references ika_users (id),
  status text not null default 'DRAFT' check (status in ('DRAFT', 'PENDING_PAYMENT', 'PAID', 'FULFILLED', 'CANCELLED', 'EXPIRED', 'FAILED', 'REFUNDED')),
  country_code char(2) not null references ika_countries (code),
  currency char(3) not null check (currency ~ '^[A-Z]{3}$'),
  total_amount bigint not null default 0 check (total_amount >= 0 and total_amount <= 1000000000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  status_changed_at timestamptz not null default now()
);
create index if not exists ika_commercial_orders_user_idx on ika_commercial_orders (user_id, created_at desc);
create index if not exists ika_commercial_orders_status_idx on ika_commercial_orders (status, created_at);

-- Lignes : copie du produit au moment de la commande. Modifier ou désactiver le produit ensuite ne change jamais une commande existante.
create table if not exists ika_order_items (
  id text primary key,
  order_id text not null references ika_commercial_orders (id) on delete cascade,
  product_id text references ika_commercial_products (id) on delete set null,
  product_code text not null,
  name text not null,
  module_code text not null,
  pricing_mode text not null check (pricing_mode in ('FIXED', 'PER_PERIOD', 'PERCENT')),
  unit_amount bigint not null default 0 check (unit_amount >= 0),
  rate_bp integer,
  duration_days integer,
  quantity integer not null default 1 check (quantity > 0 and quantity <= 1000),
  currency char(3) not null check (currency ~ '^[A-Z]{3}$'),
  line_amount bigint not null default 0 check (line_amount >= 0),
  conditions text not null default '',
  terms_version integer not null default 0
);
create index if not exists ika_order_items_order_idx on ika_order_items (order_id);

-- Historique des changements de statut (ajout seulement).
create table if not exists ika_order_events (
  id text primary key,
  order_id text not null references ika_commercial_orders (id) on delete cascade,
  from_status text,
  to_status text not null,
  actor_id text references ika_users (id) on delete set null,
  note text not null default '' check (char_length(note) <= 500),
  created_at timestamptz not null default now()
);
create index if not exists ika_order_events_order_idx on ika_order_events (order_id, created_at);

-- Raccord paiement : commande liée (facultative, les paiements existants restent valides) et devise (XOF pour l'historique).
alter table ika_payments add column if not exists order_id text references ika_commercial_orders (id) on delete set null;
alter table ika_payments add column if not exists currency char(3) not null default 'XOF';
create index if not exists ika_payments_order_idx on ika_payments (order_id) where order_id is not null;
