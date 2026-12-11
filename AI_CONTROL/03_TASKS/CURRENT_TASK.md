# Tâche courante — TASK-025, lot 3 : contrôles HTTP des sauvegardes

- Date : 11/12/2026.
- Base : `main` au commit `f3245cf3195aa865a0fba2ead3496882ca28bca7` (PR #245 fusionnée).
- Autorisation : EXEC-001 ACTIVE ; corrections réversibles, tests et documentation sur branche dédiée. Aucun merge, déploiement, accès Render/Neon/production, secret, paiement réel ni restauration de production.
- Branche : `audit/task-025-batch-3-2026-12-11`.
- Objectif du lot : renforcer la preuve HTTP des routes Owner de sauvegarde, dans la priorité TASK-025 (sécurité, permissions, restauration jetable).
- Code ajouté : `test/owner-backups-access-http.test.js`, utilisant le vrai service `createStats`, les vraies fonctions `can` et `NON_DELEGABLE`, avec stockage et moteur de sauvegarde simulés.
- Cas couverts : ADMIN (même avec un grant simulé) refusé sur déclenchement, consultation, vérification et journalisation ; aucun SQL, fichier ou audit de succès après refus ; SUPERADMIN autorisé et actions journalisées.
- Inventaire actuel du test statique sur `main` : 226 endpoints runtime, 225 déclarations, 123 gardes explicites et 102 contrôles délégués au service. La matrice positive/négative exhaustive de toutes les routes reste ouverte.
- Tests : aucun test local exécuté dans cet environnement ; CI de la PR à attendre. Le test ne simule pas une restauration PostgreSQL réelle.
- Prochaine étape : ouvrir une PR brouillon, contrôler la CI, puis poursuivre la matrice route → délégation → permission → service → SQL → audit.
