# Relais IKA SÔ — 16/12/2026 — TASK-025

- Dépôt : `bkontao-crypto/Ika-so`.
- Branche d’intégration : `Nouvelle/Conception_de_sponsoring`, HEAD de départ vérifié `d25aac315140ec18ab9b955034c279245ebb324d`.
- Branche de travail : `test/task-025-sanctions-postgres-atomicity-2026-12-15`.
- Autorisation : EXEC-001 ACTIVE ; autorisation TASK-025 niveau A consignée dans `APPROVALS.md`.
- PR #311 ouverte vers la branche d’intégration, non fusionnée : https://github.com/bkontao-crypto/Ika-so/pull/311
- Test ajouté : `test/staff-account-status-pg.test.js`. Il vérifie le rollback PostgreSQL si l'audit de modération échoue, le bannissement réussi (profil, annonces, sessions et audits), puis la levée et la restauration de la seule visibilité mémorisée.
- CI push #49581356075 sur le commit `6dc74c58a0afc3a243f48340206e8dc4fb688304` : les trois jobs `test`, `docker` et `service-worker` sont réussis.
- Aucun code applicatif, migration, permission ou règle métier modifiés. Aucune base de production, opération Neon/Render, aucun déploiement, paiement ou SMS réel.
- PR #310 antérieurement fusionnée par le propriétaire ; PR #266 reste distincte, ciblant `main`, non modifiée. `main` reste hors périmètre.

## Reprise

1. Le propriétaire examine la PR #311 et décide de sa fusion.
2. Après fusion, reprendre la prochaine lacune non couverte de TASK-025, en réutilisant les tests déjà fusionnés et en distinguant défaut confirmé et manque de couverture.

## Garde-fous

Un seul agent écrivain par tâche. Aucune fusion par l'agent, aucun déploiement, aucune opération Neon/Render/production, aucun paiement/SMS réel. Distinguer tests simulés et tests PostgreSQL réellement exécutés.
