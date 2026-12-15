# Tâche courante — TASK-025 : matrice de sécurité des routes staff

- Date : 15/12/2026.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, HEAD de départ vérifié `269f6463c755a76b3c4a52f7b8ea047ec83f7ca6` (après fusion PR #280).
- Branche active : `audit/task-025-premium-export-http-matrix-2026-12-15`.
- Autorisation : EXEC-001 ACTIVE ; TASK-025 autorisée pour corrections réversibles, tests et documentation. Fusion réservée au propriétaire.
- Statut : EN COURS — tests HTTP ajoutés pour le workflow Premium et les exports sensibles ; CI de ce lot à exécuter. Matrice exhaustive et restauration PostgreSQL jetable restent ouvertes.
- Un seul agent écrivain sur cette tâche.

## État de référence
- PR #276, #277, #278, #279 et #280 fusionnées dans la branche de test.
- CI PR #280 : run #49444819345 réussi sur tests PostgreSQL, Docker et Service Worker.
- PR #266 vers `main` reste ouverte et hors périmètre.

## Lot actif
- Demandes Premium : ADMIN avec délégation `payments` autorisé pour la file et la revue des étapes ; USER, MODERATOR et ADMIN sans délégation refusés.
- Remboursements Premium : validation/annulation des étapes et décision finale réservées au SUPERADMIN.
- Exports : répertoire utilisateurs protégé par le module `users` et le rôle ADMIN ; exports du journal d'activité protégés par le module `activity` et la permission `audit.read`.
- Vérification `Cache-Control: no-store` pour les exports testés.
- Commit des tests : `b1c37fae42bb7bfe92abb3b53cc2de256a0319ba`.
- Aucun code de production, migration, règle métier ou donnée modifiés.

## Exclusions
Aucune migration, restauration réelle hors base jetable explicitement autorisée, accès/changement Render/Neon/production, secret, paiement/SMS réel, déploiement, fusion par l'agent ou modification de `main`.
