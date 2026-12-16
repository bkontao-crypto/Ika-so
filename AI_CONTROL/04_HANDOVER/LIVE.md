# Relais IKA SÔ — 16/12/2026 — TASK-025

- Dépôt : `bkontao-crypto/Ika-so`.
- Branche d’intégration vérifiée : `Nouvelle/Conception_de_sponsoring`, HEAD `a3f3ca7f90e93b3f6b6eec68ef673d9759d1b287`.
- PR #311 : fusionnée par le propriétaire ; commit de fusion `a3f3ca7f90e93b3f6b6eec68ef673d9759d1b287`.
- CI #49581356075 : jobs `test`, `docker`, `service-worker` réussis sur le commit `6dc74c58a0afc3a243f48340206e8dc4fb688304`. Ce résultat ne constitue pas une validation de production.
- Test intégré : `test/staff-account-status-pg.test.js`, couvrant le rollback PostgreSQL de sanction, le bannissement réussi et la levée.
- PR #312 ouverte vers la branche d’intégration : https://github.com/bkontao-crypto/Ika-so/pull/312. Elle ne contient que les deux fichiers de suivi réconciliés.
- PR #266 reste ouverte vers `main`, hors périmètre ; aucune autre PR ouverte vers la branche d’intégration n'a été détectée.
- Contrôle des pièces privées : protections et tests déjà présents dans TASK-027/TASK-028 et dans les tests HTTP/service ; ne pas dupliquer cette couverture.
- Branche documentaire : `docs/task-025-reconcile-pr311-merged-2026-12-16`.

## Reprise

1. Le propriétaire examine et décide de fusionner ou non la PR #312.
2. Après fusion, poursuivre TASK-025 sur les chemins sensibles non encore couverts par une preuve précise.
3. Garder la restauration PostgreSQL en attente d’une base jetable identifiée et d’une autorisation explicite.

## Garde-fous

Un seul agent écrivain par tâche. Aucune fusion par l’agent, aucun déploiement, aucune opération Neon/Render/production, aucun paiement/SMS réel. Aucun travail sur `main`.
