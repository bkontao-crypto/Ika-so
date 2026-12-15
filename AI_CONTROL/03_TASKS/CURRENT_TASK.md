# Tâche courante — TASK-025 : matrice de sécurité des routes staff

- Date : 15/12/2026.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, HEAD de référence du lot courant `2e8b1d0e16b7264f83624b080871d6c4d451f05f` (après fusion des PR #282, #283 et #284).
- Branche active : `audit/task-025-payout-approval-execution-pg-2026-12-15` (PR #285 ouverte en brouillon, HEAD `ef850145368fe87de6d5e8154039e054ef8a8580`).
- Autorisation : EXEC-001 ACTIVE ; TASK-025 autorisée pour corrections réversibles, tests et documentation. Fusion réservée au propriétaire.
- Statut : EN COURS — PR #284 fusionnée par le propriétaire ; CI #49450601190 verte sur PostgreSQL, Docker et Service Worker. Test PostgreSQL du cycle de retrait ajouté dans `test/payouts-decisions-pg.test.js` ; PR #285 ouverte en brouillon ; CI #49453296834 (push) et #49453301947 (pull_request) vertes sur PostgreSQL, Docker et Service Worker ; 1 204 tests, 0 échec. Matrice exhaustive et preuve de restauration PostgreSQL jetable restent ouvertes.
- Un seul agent écrivain sur cette tâche.

## État de référence
- PR #276 à #284 fusionnées dans la branche de test.
- CI PR #280 : run #49444819345 réussi sur tests PostgreSQL, Docker et Service Worker.
- CI PR #281 : run #49445619164 réussi sur tests PostgreSQL, Docker et Service Worker.
- PR #284 : run #49450601190 réussi sur tests PostgreSQL, Docker et Service Worker.
- PR #266 vers `main` reste ouverte et hors périmètre.

## Couverture récente
- Demandes Premium : ADMIN avec délégation `payments` autorisé pour la file et la revue des étapes ; USER, MODERATOR et ADMIN sans délégation refusés.
- Remboursements Premium : validation/annulation des étapes et décision finale réservées au SUPERADMIN.
- Exports : répertoire utilisateurs protégé par le module `users` et le rôle ADMIN ; exports du journal d'activité protégés par le module `activity` et la permission `audit.read`.
- Gestion des offres : lecture des offres et création, activation/désactivation et modification des tarifs réservées au SUPERADMIN selon les gardes de service `payments.manage` et `offres.tarifs`. Tests HTTP ajoutés sur cinq routes.
- Paiements : couverture existante de la propriété des factures, signature et dédoublonnage des webhooks ; le lot PR #284 ajoute les assertions sur `MISMATCH` sans application et remboursement partiel journalisé sans statut `REFUNDED`, avec rejeu idempotent.
- Retraits : test PostgreSQL du cycle de validation/exécution manuelle simulée ajouté dans `test/payouts-decisions-pg.test.js` ; PR #285 à ouvrir.
- Aucun code de production, migration, règle métier ou donnée modifiés.

## Limites
Les tests de ce lot vérifient les gardes HTTP et les appels aux mocks de service ; ils ne constituent pas une preuve complète des effets SQL/audit. La restauration PostgreSQL reste à prouver sur une base jetable identifiée et autorisée.

## Exclusions
Aucune migration, restauration réelle hors base jetable explicitement autorisée, accès/changement Render/Neon/production, secret, paiement/SMS réel, déploiement, fusion par l'agent ou modification de `main`.
