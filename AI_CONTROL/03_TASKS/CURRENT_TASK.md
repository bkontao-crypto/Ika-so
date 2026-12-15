# Tâche courante — TASK-025 : matrice de sécurité des routes staff

- Date : 15/12/2026.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, HEAD confirmé `bdf583d55da92dfcefa643d0fcd8252f960323e6` après fusion propriétaire de la PR #288.
- Branche active : `audit/task-025-reconcile-pr288-2026-12-15`, créée depuis le HEAD de la branche de test.
- Autorisation : EXEC-001 ACTIVE ; TASK-025 autorisée pour corrections réversibles, tests et documentation. Fusion réservée au propriétaire.
- Statut : EN COURS. PR #276 à #288 fusionnées dans la branche de test ; CI #49459673464 de PR #288 réussie sur `test`, `docker` et `service-worker`. La matrice exhaustive et la preuve de restauration PostgreSQL jetable restent ouvertes.
- Un seul agent écrivain sur cette tâche.

## État de référence
- PR #288 : https://github.com/bkontao-crypto/Ika-so/pull/288 — fusionnée par le propriétaire le 15/12/2026 à 04:04:09 UTC ; commit de fusion `bdf583d55da92dfcefa643d0fcd8252f960323e6`.
- PR #266 vers `main` reste ouverte et hors périmètre.
- Comparaison vérifiée : branche de test divergente de `main`, 249 commits en avance et 9 en retard au moment du contrôle. Aucune synchronisation ni fusion vers `main` n'est autorisée.

## Couverture récente
- Demandes Premium, remboursements Premium, exports sensibles, gestion des offres, propriété des factures, signature/dédoublonnage des webhooks, montant incohérent, remboursement partiel et cycle de validation/exécution/régularisation des retraits couverts par les lots précédents.
- PR #286 : test HTTP de `POST /staff/accounts/:id/reset-link` ; délégation `users`, hiérarchie des rangs et réponse `Cache-Control: no-store`.
- PR #287 : tests HTTP de `GET/POST /staff/owner/restores`. ADMIN refusé ; SUPERADMIN autorisé ; lecture/insertion SQL du journal et audit vérifiés ; aucune restauration exécutée.
- PR #288 : test HTTP de `POST /staff/accounts/:id/status` couvrant délégation `moderation`, sanctions RESTRICTED/BANNED, hiérarchie des rôles, refus d'auto-sanction et écritures/audits transactionnels.
- CI PR #288 : run #49459673464 entièrement réussi ; jobs `test`, `docker` et `service-worker` tous terminés avec succès.
- Les PR #286 à #288 ajoutent de la couverture de test et du suivi ; elles ne modifient pas le code de production, les migrations, les permissions ni les règles métier.

## Limites
Les tests HTTP à mocks vérifient les barrières de route et les appels de service simulés ; ils ne constituent pas à eux seuls une preuve complète des effets SQL/audit en environnement PostgreSQL. La restauration PostgreSQL reste à prouver uniquement sur une base jetable identifiée et explicitement autorisée.

## Prochaine étape
Poursuivre la matrice route→délégation→permission→service→SQL→audit sur les routes staff sensibles restantes, en réutilisant les tests existants et sans dupliquer les scénarios fusionnés. Identifier les lacunes réelles avant d'ajouter un lot ciblé.

## Exclusions
Aucune migration, restauration hors base jetable identifiée et explicitement autorisée, accès/changement Render/Neon/production, secret, paiement/SMS réel, déploiement, fusion par l'agent ou modification de `main`.
