# Tâche courante — TASK-025 : matrice de sécurité des routes staff

- Date : 15/12/2026.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, HEAD de référence `fe54e3e9e8fa900d79f09137c61c6b6696eeb57e` après fusion propriétaire de la PR #286.
- Branche active de réconciliation documentaire : `audit/task-025-reconcile-pr286-2026-12-15` (PR #286 fusionnée ; aucune nouvelle modification applicative).
- Autorisation : EXEC-001 ACTIVE ; TASK-025 autorisée pour corrections réversibles, tests et documentation. Fusion réservée au propriétaire.
- Statut : EN COURS — PR #285 et PR #286 fusionnées par le propriétaire dans la branche de test. CI post-fusion #49454443143 de PR #285 réussie ; CI de PR #286 #49456773405 réussie (test, Docker, Service Worker). Matrice exhaustive et preuve de restauration PostgreSQL jetable restent ouvertes.
- Un seul agent écrivain sur cette tâche.

## État de référence
- PR #276 à #286 fusionnées dans la branche de test ; PR #266 vers `main` reste ouverte et hors périmètre.
- PR #285 : test PostgreSQL du cycle complet de retrait ; 1 204 tests réussis, 0 échec sur le HEAD final ; fusion par le propriétaire au commit `55cd97dfaa84418ee5309c1cc45a9222d42290a2`.
- CI post-fusion PR #285 : run #49454443143 réussi.
- PR #286 : https://github.com/bkontao-crypto/Ika-so/pull/286 — fusionnée par le propriétaire le 15/12/2026 à 03:46:41 UTC ; commit `fe54e3e9e8fa900d79f09137c61c6b6696eeb57e`.

## Couverture récente
- Demandes Premium, remboursements Premium, exports sensibles, gestion des offres, propriété des factures, signature/dédoublonnage des webhooks, montant incohérent, remboursement partiel et cycle de validation/exécution/régularisation des retraits couverts par les lots précédents.
- PR #286 : test HTTP de `POST /staff/accounts/:id/reset-link` ; refus USER/MODERATOR/ADMIN sans délégation `users`, autorisation ADMIN délégué pour un compte de rang inférieur, refus des cibles de rang égal/supérieur, autorisation SUPERADMIN vers ADMIN et réponse `Cache-Control: no-store`.
- PR #286 ne modifie que `test/p0-security-http.test.js` ; aucun code de production, migration, règle métier ou permission modifiés. Le premier CI a échoué sur une erreur de syntaxe introduite dans le test ; le marqueur fautif a été retiré dans le commit `63ec95f017c3d0b1cb867a31992d3725f2b7c22c`, puis le run #49456773405 a réussi sur les trois jobs.
- Lot suivant préparé sur la branche active : tests HTTP de `GET/POST /staff/owner/restores`. Ils vérifient le refus ADMIN malgré délégation, l'accès SUPERADMIN, l'écriture SQL du journal et l'audit, sans déclencher de restauration.

## Limites
Les tests HTTP à mocks vérifient la barrière de route et l'absence d'appel service en cas de refus ; ils ne constituent pas une preuve complète des effets SQL/audit. La restauration PostgreSQL reste à prouver sur une base jetable identifiée et explicitement autorisée.

## Exclusions
Aucune migration, restauration hors base jetable explicitement autorisée, accès/changement Render/Neon/production, secret, paiement/SMS réel, déploiement, fusion par l'agent ou modification de `main`.
