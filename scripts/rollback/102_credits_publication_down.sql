-- Retour arrière de la migration 102. ATTENTION : supprime tous les crédits de publication (libres et utilisés) : les exporter avant.
-- Les annonces déjà créées avec un crédit restent en place ; elles compteront de nouveau dans le plafond gratuit.
-- À lancer AVANT les retours arrière 101 et 100. Le code (server/services/publication-credits.js, activateur PUBLICATION) doit être retiré ou rétabli.
begin;
drop table if exists ika_publication_credits;
delete from _migrations where name = '102_credits_publication.sql';
commit;
