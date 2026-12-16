# Tâche courante — TASK-025 : matrice de sécurité des routes staff

- Date : 16/12/2026.
- Branche d’intégration : `Nouvelle/Conception_de_sponsoring`, HEAD de départ vérifié `d25aac315140ec18ab9b955034c279245ebb324d`.
- Branche de travail : `test/task-025-sanctions-postgres-atomicity-2026-12-15`.
- Autorisation : EXEC-001 ACTIVE ; TASK-025 niveau A pour ce lot, ajout de tests réversibles et documentation uniquement. Fusion réservée au propriétaire.
- Statut : PR #311 ouverte vers `Nouvelle/Conception_de_sponsoring`, non fusionnée. La branche contient le test PostgreSQL `test/staff-account-status-pg.test.js` et les mises à jour de suivi.
- Périmètre : bannissement et levée de compte avec PostgreSQL isolé ; vérification des mutations du profil, du masquage/restauration des annonces, de la fermeture des sessions, des deux audits et du rollback intégral après échec provoqué de l'audit de modération.
- CI push #49581356075 sur le commit `6dc74c58a0afc3a243f48340206e8dc4fb688304` : jobs `test`, `docker` et `service-worker` tous terminés avec succès. Le job test comprend le démarrage de PostgreSQL et l'exécution des tests d'intégration.
- Exclusions : aucun code applicatif, migration, permission ou règle métier modifiés ; aucune base de production, Neon/Render, déploiement, paiement ou SMS réel ; aucune fusion par l'agent ; aucun changement de `main`.
- PR #310 est antérieurement fusionnée par le propriétaire ; PR #266 reste distincte et inchangée.

## Prochaine action

Le propriétaire doit examiner et, s'il l'approuve, fusionner la PR #311. Après fusion, reprendre la prochaine lacune non couverte de TASK-025 sans dupliquer les tests existants.

## Garde-fous

Aucune fusion par l'agent, aucun déploiement, aucune opération sur données de production, aucun accès/changement Neon ou Render, aucun paiement/SMS réel. Distinguer tests simulés, tests PostgreSQL et validation opérationnelle.
