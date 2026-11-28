-- Système économique, Phase 2 (suite) : permettre à ika_payments de porter le paiement d'une commande commerciale.
-- Migration ADDITIVE : assouplit deux colonnes et élargit un contrôle ; aucune ligne existante n'est modifiée.
-- Un paiement de commande n'a ni offre (ika_offers) ni durée : il est lié à ika_commercial_orders par order_id (migration 100).
-- Aucun produit ni module n'est activé ici. Relançable sans effet.
-- Retour arrière : scripts/rollback/101_paiements_commandes_down.sql

alter table ika_payments alter column offer_code drop not null;
alter table ika_payments alter column days drop not null;

alter table ika_payments drop constraint if exists ika_payments_kind_check;
alter table ika_payments add constraint ika_payments_kind_check check (kind in ('BOOST', 'PREMIUM', 'ORDER'));

-- Garde-fou contre le double paiement : au plus un paiement en attente par commande (deux clics simultanés ne créent pas deux paiements).
create unique index if not exists ika_payments_order_pending_idx on ika_payments (order_id) where order_id is not null and status = 'PENDING';
