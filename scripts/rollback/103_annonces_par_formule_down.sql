-- Retour arrière de la migration 103. ATTENTION : supprime la colonne ika_order_items.listings_included (nombre d'annonces figé par commande).
-- Les crédits déjà créés (ika_publication_credits) ne sont pas touchés. Retirer d'abord le code (server/lib/publication-credits.js, economy-activators.js) ou revenir à la version précédente.
begin;
alter table ika_order_items drop column if exists listings_included;
delete from _migrations where name = '103_annonces_par_formule.sql';
commit;
