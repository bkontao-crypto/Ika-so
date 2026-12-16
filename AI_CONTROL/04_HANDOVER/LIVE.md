# Relais IKA SÔ — 16/12/2026 — TASK-025

- Dépôt : `bkontao-crypto/Ika-so`.
- Branche d’intégration : `Nouvelle/Conception_de_sponsoring`, HEAD `b49ca597958ae6c5cfc58f2ab451943b82cb6136`, commit de fusion de PR #314.
- PR #311 à #314 : fusionnées par le propriétaire.
- CI PR #313, run `49692158782` : test, Docker et Service Worker réussis.
- CI PR #314, run `49692353460` : test PostgreSQL, Docker et Service Worker réussis.
- PR #314 ajoute `test/permission-grants-audit-rollback-pg.test.js` : l'échec forcé de l'audit annule l'octroi ou le retrait de permission ; les deux opérations réussissent après retrait du trigger.
- Test PostgreSQL exécuté par la CI sur la base de test `DATABASE_URL_TEST). Aucun test local revendiqué.
- Documents de suivi réconciliés sur la branche `docs/task-025-reconcile-after-pr314-2026-12-16` ; PR de documentation à faire examiner par le propriétaire.
- Portée des lots #313/#314 : tests et suivi uniquement ; aucun code métier, permission, migration, donnée persistante, configuration, paiement réel, déploiement ou opération Neon/Render/production modifié.
- PR #266 reste ouverte vers `main`, hors périmètre.
- Matrice TASK-025 encore incomplète : continuer sur les opérations sensibles non encore démontrées. Restauration PostgreSQL en attente d'une base jetable identifiée et d'une autorisation explicite.

## Garde-fous

Un seul agent écrivain par tâche. Aucune fusion par l'agent, aucun déploiement, aucune opération Neon/Render/production, aucun paiement/SMS réel. Aucun travail sur `main`.
