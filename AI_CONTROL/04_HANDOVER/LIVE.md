# Relais IKA SÔ — 15/12/2026 — TASK-025

- Dépôt : `bkontao-crypto/Ika-so`.
- Branche d’intégration : `Nouvelle/Conception_de_sponsoring`, HEAD vérifié `d25aac315140ec18ab9b955034c279245ebb324d`.
- Branche de travail active : `test/task-025-sanctions-postgres-atomicity-2026-12-15`, issue du HEAD d’intégration ci-dessus.
- Autorisation : EXEC-001 ACTIVE ; autorisation TASK-025 niveau A consignée dans `APPROVALS.md`.
- Changement ajouté : `test/staff-account-status-pg.test.js`, test PostgreSQL sur base jetable. Il force un échec du second audit pour vérifier le rollback de l'état du compte, des annonces, des sessions et du premier audit ; vérifie ensuite le bannissement réussi, la fermeture de session, les deux audits et la levée avec restauration de la seule visibilité mémorisée.
- Aucun code applicatif, migration, permission ou règle métier modifiés. Aucun accès à la production, Neon ou Render ; aucun paiement/SMS réel.
- CI push #49490979758 : Service Worker et Docker réussis ; job PostgreSQL/tests encore en cours. Ne pas ouvrir la PR avant résultat final du job test.
- PR #310 fusionnée par le propriétaire ; PR #266 reste une PR distincte ciblant `main`, non modifiée. `main` reste hors périmètre.

## Reprise

1. Terminer le suivi de la CI #49490979758 et inspecter les logs si le test échoue.
2. Si les trois jobs réussissent, relire le diff, ouvrir une PR niveau A vers `Nouvelle/Conception_de_sponsoring` et laisser la fusion au propriétaire.
3. Après fusion, reprendre la prochaine lacune non couverte de TASK-025 sans dupliquer les tests existants.

## Garde-fous

Un seul agent écrivain sur la tâche. Aucune fusion par l'agent, aucun déploiement, aucune migration réelle, aucune opération Neon/Render/production, aucun paiement/SMS réel et aucune restauration réelle. Distinguer tests simulés et tests PostgreSQL réellement exécutés.
