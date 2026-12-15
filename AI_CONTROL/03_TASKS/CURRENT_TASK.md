# Tâche courante — TASK-025 : matrice de sécurité des routes staff

- Date : 15/12/2026.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, HEAD de référence du lot courant `ab780cdfbf232a4ee9390f60240d5bbddc7b9811` (après fusion des PR #282 et #283).
- Branche active : `audit/task-025-payment-mismatch-partial-refund-2026-12-15` (PR #284).
- Autorisation : EXEC-001 ACTIVE ; TASK-025 autorisée pour corrections réversibles, tests et documentation. Fusion réservée au propriétaire.
- Statut : EN COURS — PR #283 fusionnée par le propriétaire ; CI #49448780136 verte (1 201 tests, 0 échec ; Docker et Service Worker verts). PR #284 ouverte en brouillon : deux tests webhook sur montant incohérent et remboursement partiel ; CI #49450482489 en cours de vérification. Matrice exhaustive et preuve de restauration PostgreSQL jetable restent ouvertes.
- Un seul agent écrivain sur cette tâche.

## État de référence
- PR #276 à #283 fusionnées dans la branche de test.
- CI PR #280 : run #49444819345 réussi sur tests PostgreSQL, Docker et Service Worker.
- CI PR #281 : run #49445619164 réussi sur tests PostgreSQL, Docker et Service Worker.
- PR #266 vers `main` reste ouverte et hors périmètre.

## Couverture récente
- Demandes Premium : ADMIN avec délégation `payments` autorisé pour la file et la revue des étapes ; USER, MODERATOR et ADMIN sans délégation refusés.
- Remboursements Premium : validation/annulation des étapes et décision finale réservées au SUPERADMIN.
- Exports : répertoire utilisateurs protégé par le module `users` et le rôle ADMIN ; exports du journal d'activité protégés par le module `activity` et la permission `audit.read`.
- Gestion des offres : lecture des offres et création, activation/désactivation et modification des tarifs réservées au SUPERADMIN selon les gardes de service `payments.manage` et `offres.tarifs`. Tests HTTP ajoutés sur cinq routes.\n- Paiements : couverture existante de la propriété des factures, signature et dédoublonnage des webhooks ; le lot PR #284 ajoute les assertions sur `MISMATCH` sans application et remboursement partiel journalisé sans statut `REFUNDED`, avec rejeu idempotent.
- Aucun code de production, migration, règle métier ou donnée modifiés.

## Limites
Les tests de ce lot vérifient les gardes HTTP et les appels aux mocks de service ; ils ne constituent pas une preuve complète des effets SQL/audit. La restauration PostgreSQL reste à prouver sur une base jetable identifiée et autorisée.

## Exclusions
Aucune migration, restauration réelle hors base jetable explicitement autorisée, accès/changement Render/Neon/production, secret, paiement/SMS réel, déploiement, fusion par l'agent ou modification de `main`.
