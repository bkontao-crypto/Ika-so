-- Système économique, Phase 3B : crédits de publication payés (annonce au-delà du quota gratuit).
-- Migration ADDITIVE : une table nouvelle, aucune table existante modifiée. Relançable sans effet (if not exists).
-- Aucun crédit n'est créé ici : ils naissent uniquement quand une commande PUBLICATION est payée (webhook signé du fournisseur).
-- order_id n'a volontairement PAS de clé étrangère : les retours arrière 101 et 100 (commandes) ne doivent pas être bloqués par cette table.
-- Retour arrière : scripts/rollback/102_credits_publication_down.sql

create table if not exists ika_publication_credits (
  id text primary key,
  user_id text not null references ika_users (id) on delete cascade,
  order_id text,
  duration_days integer not null check (duration_days > 0 and duration_days <= 3660),
  listing_id text references ika_listings (id) on delete set null,
  used_at timestamptz,
  period_ends_at timestamptz, -- fin de la période payée, fixée à la première validation par la modération
  created_at timestamptz not null default now()
);
-- Crédits libres d'un compte (consommation dans l'ordre d'achat).
create index if not exists ika_publication_credits_free_idx on ika_publication_credits (user_id, created_at, id) where listing_id is null and used_at is null;
create index if not exists ika_publication_credits_order_idx on ika_publication_credits (order_id) where order_id is not null;
-- Une annonce ne consomme qu'un seul crédit.
create unique index if not exists ika_publication_credits_listing_idx on ika_publication_credits (listing_id) where listing_id is not null;
