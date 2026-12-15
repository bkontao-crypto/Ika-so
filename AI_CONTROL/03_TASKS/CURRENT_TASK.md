# Tâche courante — TASK-025 : matrice de sécurité des routes staff

- Date : 15/12/2026.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, HEAD de départ du lot offres `63df2502d29e167666b8c8b73b02fc059c041e53` (après fusion PR #281).
- Branche active : `audit/task-025-offer-pricing-http-2026-12-15`.
- Autorisation : EXEC-001 ACTIVE ; TASK-025 autorisée pour corrections réversibles, tests et documentation. Fusion réservée au propriétaire.
- Statut : EN COURS — PR #281 fusionnée ; CI #49445619164 verte sur PostgreSQL, Docker et Service Worker. Nouveau lot de tests HTTP sur la gestion des tarifs ajouté ; CI à contrôler. Matrice exhaustive et restauration PostgreSQL jetable restent ouvertes.
- Un seul agent écrivain sur cette tâche.

## État de référence
- PR #276 à #281 fusionnées dans la branche de test.
- CI PR #280 : run #49444819345 réussi sur tests PostgreSQL, Docker et Service Worker.
- CI PR #281 : run #49445619164 réussi sur tests PostgreSQL, Docker et Service Worker.
- PR #266 vers `main` reste ouverte et hors périmètre.

## Couverture récente
- Demandes Premium : ADMIN avec délégation `payments` autorisé pour la file et la revue des étapes ; USER, MODERATOR et ADMIN sans délégation refusés.
- Remboursements Premium : validation/annulation des étapes et décision finale réservées au SUPERADMIN.
- Exports : répertoire utilisateurs protégé par le module `users` et le rôle ADMIN ; exports du journal d'activité protégés par le module `activity` et la permission `audit.read`.
- Gestion des offres : lecture des offres et création, activation/désactivation et modification des tarifs réservées au SUPERADMIN selon les gardes de service `payments.manage` et `offres.tarifs`. Tests HTTP ajoutés sur cinq routes.
- Aucun code de production, migration, règle métier ou donnée modifiés.

## Limites
Les tests de ce lot vérifient les gardes HTTP et les appels aux mocks de service ; ils ne constituent pas une preuve complète des effets SQL/audit. La restauration PostgreSQL reste à prouver sur une base jetable identifiée et autorisée.

## Exclusions
Aucune migration, restauration réelle hors base jetable explicitement autorisée, accès/changement Render/Neon/production, secret, paiement/SMS réel, déploiement, fusion par l'agent ou modification de `main`.
