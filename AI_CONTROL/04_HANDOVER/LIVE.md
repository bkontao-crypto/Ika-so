# Relais — 11/12/2026 — TASK-025 lot 3

- PR #245 fusionnée dans `main` : `f3245cf3195aa865a0fba2ead3496882ca28bca7`.
- PR #246 brouillon : `audit/task-025-batch-3-2026-12-11`.
- Test : `test/owner-backups-access-http.test.js`, vrai routeur/service/règles permission ; DB et exécuteur backup simulés.
- Scénario ADMIN réussi : quatre refus, aucun SQL/fichier/audit.
- CI #5032 : échec du scénario SUPERADMIN sur le nombre attendu de requêtes SQL : 5 réelles contre 4 attendues. Les quatre routes déclenchent cinq requêtes, la liste en déclenchant deux. Pas d'échec d'autorisation observé.
- Correction du test poussée : attente de 5 requêtes avec commentaire, commit `cfe1322daedaf87722d131acf59e0ea1a698b879`.
- Nouvelle CI à contrôler sur ce HEAD. Le build Docker ne s'exécute qu'après succès de `npm test`.
- Aucun merge, déploiement Render, accès Neon, migration, donnée réelle ni restauration production.
