# Tâche courante — TASK-025 : matrice de sécurité des routes staff

- Date : 16/12/2026.
- Branche d’intégration : `Nouvelle/Conception_de_sponsoring`, HEAD vérifié après fusion de #312 : `f5bea003d03571643c4dc797fd0cddcce4d41dd9`.
- Branche de travail actuelle : `test/task-025-permission-grants-http-2026-12-16`, commit de test `3175310a0d5737ea2b720ae34ea45c9dc9951ad8`.
- Autorisation : EXEC-001 ACTIVE ; TASK-025 niveau A pour tests réversibles et documentation sur branche dédiée. Fusion réservée au propriétaire.
- PR #311 fusionnée au commit `a3f3ca7f90e93b3f6b6eec68ef673d9759d1b287`. PR #312 fusionnée au commit `f5bea003d03571643c4dc797fd0cddcce4d41dd9`.
- Lot en cours : ajout de `test/permission-grants-http.test.js` pour couvrir les routes `GET /staff/permissions`, `POST /staff/permissions/grant` et `POST /staff/permissions/revoke` : refus USER/MODERATOR/ADMIN avant SQL, parcours SUPERADMIN, audit transactionnel et refus d’une permission non délégable.
- Portée limitée aux tests et au suivi ; aucun code applicatif, permission, migration, donnée, configuration ou paiement réel modifié.
- CI : aucun run push retourné pour le commit de test au premier contrôle ; ouvrir la PR vers la branche d’intégration pour déclencher/vérifier les contrôles. Ne pas déclarer le test validé avant preuve CI.
- PR #266 reste ouverte vers `main`, hors périmètre.
- Couverture déjà traitée et à ne pas dupliquer : pièces privées TASK-027/TASK-028 ; délégations Owner via `test/owner-delegations-http.test.js` ; rôles staff et sanctions via les tests HTTP/PG déjà intégrés.
- Suite après ce lot : reprendre la matrice route → délégation → permission → service → SQL → audit sur les opérations sensibles restantes, à partir des lacunes de preuve confirmées.
- Restauration PostgreSQL : en attente d’une base jetable identifiée et d’une autorisation explicite.

## Garde-fous

Aucune fusion par l’agent, aucun déploiement, aucune opération Neon/Render/production, aucun paiement/SMS réel, aucun changement de `main`. Distinguer tests simulés, tests PostgreSQL et validation opérationnelle.
