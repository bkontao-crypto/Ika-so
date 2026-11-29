-- Système économique, Phase 3B (suite) : nombre d'annonces par formule.
-- Le produit porte déjà `quantity` (migration 098) : pour une formule de PUBLICATION ou d'ABONNEMENT, c'est le nombre d'annonces incluses
-- dans UN achat. Cette migration ajoute seulement sa photographie dans la ligne de commande (modifier le produit ensuite ne change rien).
-- Migration ADDITIVE : une colonne nullable ; NULL = comportement d'avant (1 annonce par achat de publication, aucune pour un abonnement).
-- Relançable sans effet (if not exists). Retour arrière : scripts/rollback/103_annonces_par_formule_down.sql
alter table ika_order_items add column if not exists listings_included integer check (listings_included is null or (listings_included >= 1 and listings_included <= 1000));
