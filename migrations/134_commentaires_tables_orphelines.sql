-- M-2 (audit) : clarifier le rôle réel de trois tables dont l'usage n'était pas évident.
-- Migration purement documentaire : aucun schéma, aucune colonne, aucune donnée n'est modifiée.
-- Les commentaires sont visibles dans psql (\d+) et dans tout outil de modélisation.
-- Retour arrière : scripts/rollback/134_commentaires_tables_orphelines_down.sql

-- ika_visit_sessions (migration 023) : créée pour un suivi de sessions de visite qui n'a jamais
-- été branché. Le suivi réel passe par ika_analytics_events (événements) et ika_visitor_days
-- (agrégat journalier). La table est conservée (aucune donnée à perdre, aucun code ne l'écrit)
-- et n'est lue que par la purge RGPD de server/services/rights.js.
comment on table ika_visit_sessions is
  'RÉSERVÉE — non alimentée. Le suivi de visites réel utilise ika_analytics_events et ika_visitor_days. Seule lecture : purge RGPD (server/services/rights.js). Ne pas brancher sans décision explicite.';

-- stored_files (migration 009) : bien utilisée, mais par des requêtes construites dans
-- server/lib/file-storage.js (insert/select) et référencée par clés étrangères (ika_proofs,
-- ika_listing_photos, ika_transactions…). L'analyse statique ne la voyait pas car le nom de
-- table n'apparaît pas dans une constante partagée.
comment on table stored_files is
  'Fichiers binaires (images, PDF) stockés en base. Écrite et lue par server/lib/file-storage.js ; référencée par ika_proofs, ika_listing_photos, ika_transactions. Ne pas renommer.';

-- ika_role_permissions (migration 025) : désormais réellement lue au démarrage par
-- server/services/permission-matrix.js (M-1). La matrice du code reste le repli si la base
-- est illisible ; les permissions non déléguables restent acquises à SUPERADMIN.
comment on table ika_role_permissions is
  'Matrice rôle → permission, lue au démarrage et toutes les 60 s par server/services/permission-matrix.js. Repli : server/lib/permissions.js. Les permissions non déléguables ne peuvent pas être retirées à SUPERADMIN.';
