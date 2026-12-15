# Tâche courante — TASK-025 : matrice de sécurité des routes staff

- Date : 15/12/2026.
- Branche d’intégration : `Nouvelle/Conception_de_sponsoring`, HEAD vérifié `d25aac315140ec18ab9b955034c279245ebb324d`.
- Branche de travail : `test/task-025-sanctions-postgres-atomicity-2026-12-15`.
- Autorisation : EXEC-001 ACTIVE ; TASK-025 niveau A pour ce lot, ajout de tests réversibles et documentation uniquement. Fusion réservée au propriétaire.
- Statut : EN COURS. Test PostgreSQL ajouté dans `test/staff-account-status-pg.test.js` ; commit initial `01d5cf4cceea977bb0d5718fceb6b18b7003f274`. Suivi et autorisation consignés sur la branche.
- Périmètre : bannissement et levée de compte avec PostgreSQL réel isolé ; vérification des modifications de profil, masquage/restauration d'annonces, fermeture des sessions, écritures des deux audits et rollback intégral après échec provoqué du second audit.
- Exclusions : aucun code applicatif, migration, permission ou règle métier modifiés ; aucune base de production, Neon/Render, déploiement, paiement ou SMS réel ; aucune fusion par l'agent ; aucun changement de `main`.
- CI push #49490979758 : jobs Service Worker et Docker réussis ; job test/PostgreSQL encore en cours au dernier contrôle.
- PR #310 fusionnée par le propriétaire ; PR #266 reste distincte et inchangée.

## Prochaine action

Attendre la fin du job test/PostgreSQL #49490979758. En cas d'échec, examiner ses logs et corriger uniquement ce test sur la même branche. Si la CI est verte, relire le diff et ouvrir une PR vers `Nouvelle/Conception_de_sponsoring`, sans la fusionner.
