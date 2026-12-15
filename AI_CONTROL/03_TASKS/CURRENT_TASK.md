# Tâche courante — TASK-025 : matrice de sécurité des routes staff

- Date : 15/12/2026.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, HEAD de référence `55cd97dfaa84418ee5309c1cc45a9222d42290a2` après fusion de la PR #285 par le propriétaire.
- Branche active : `audit/task-025-staff-reset-link-http-2026-12-15`, HEAD `5c422a5587a87de3769fe730122343c683d0e603` (test HTTP en cours de validation, PR #286 en brouillon).
- Autorisation : EXEC-001 ACTIVE ; TASK-025 autorisée pour corrections réversibles, tests et documentation. Fusion réservée au propriétaire.
- Statut : EN COURS — PR #285 fusionnée par le propriétaire ; CI post-fusion #49454443143 réussie. PR #286 ajoute une matrice HTTP sur la génération des liens de réinitialisation staff ; CI de la PR #286 à contrôler. Matrice exhaustive et preuve de restauration PostgreSQL jetable restent ouvertes.
- Un seul agent écrivain sur cette tâche.

## État de référence
- PR #276 à #285 fusionnées dans la branche de test ; PR #266 vers `main` reste ouverte et hors périmètre.
- PR #285 : test PostgreSQL du cycle complet de retrait ; 1 204 tests réussis, 0 échec sur le HEAD final ; fusion par le propriétaire au commit `55cd97dfaa84418ee5309c1cc45a9222d42290a2`.
- CI post-fusion PR #285 : run #49454443143 réussi.
- PR #286 : https://github.com/bkontao-crypto/Ika-so/pull/286 — brouillon vers la branche de test ; fusion réservée au propriétaire.

## Couverture récente
- Demandes Premium, remboursements Premium, exports sensibles, gestion des offres, propriété des factures, signature/dédoublonnage des webhooks, montant incohérent, remboursement partiel et cycle de validation/exécution/régularisation des retraits couverts par les lots précédents.
- PR #286 : test HTTP de `POST /staff/accounts/:id/reset-link` ; refus USER/MODERATOR/ADMIN sans délégation `users`, autorisation ADMIN délégué pour un compte de rang inférieur, refus des cibles de rang égal/supérieur, autorisation SUPERADMIN vers ADMIN et réponse `Cache-Control: no-store`.
- PR #286 ne modifie que `test/p0-security-http.test.js` ; aucun code de production, migration, règle métier ou permission modifiés.

## Limites
Les tests HTTP à mocks vérifient la barrière de route et l'absence d'appel service en cas de refus ; ils ne constituent pas une preuve complète des effets SQL/audit. La restauration PostgreSQL reste à prouver sur une base jetable identifiée et explicitement autorisée.

## Exclusions
Aucune migration, restauration hors base jetable explicitement autorisée, accès/changement Render/Neon/production, secret, paiement/SMS réel, déploiement, fusion par l'agent ou modification de `main`.
