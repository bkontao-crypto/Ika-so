# Tâche courante — TASK-025 : matrice de sécurité des routes staff

- Date : 15/12/2026.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, dernier HEAD de référence connu `6d3fc994762712ce83cba7e87438c42610b6a2cc` après fusion propriétaire de la PR #289.
- Branche active : `audit/task-025-delegation-audit-trail-2026-12-15`.
- Autorisation : EXEC-001 ACTIVE ; TASK-025 autorisée pour corrections réversibles, tests et documentation. Fusion réservée au propriétaire.
- Statut : EN COURS. PR #276 à #289 fusionnées dans la branche de test ; PR #290 ouverte en brouillon, CI à contrôler. Matrice exhaustive et preuve de restauration PostgreSQL jetable restent ouvertes.
- Un seul agent écrivain sur cette tâche.

## État de référence
- PR #288 : https://github.com/bkontao-crypto/Ika-so/pull/288 — fusionnée par le propriétaire le 15/12/2026 à 04:04:09 UTC ; commit `bdf583d55da92dfcefa643d0fcd8252f960323e6`.
- PR #289 : https://github.com/bkontao-crypto/Ika-so/pull/289 — fusionnée par le propriétaire le 15/12/2026 à 04:11:50 UTC ; commit de fusion `6d3fc994762712ce83cba7e87438c42610b6a2cc`. CI runs #49460521591 et #49460523852 réussis (test, docker, service-worker).
- PR #290 : https://github.com/bkontao-crypto/Ika-so/pull/290 — brouillon ouvert vers `Nouvelle/Conception_de_sponsoring`, HEAD `e2684fa463c8591733d8a3ed300383af493db446`. Correction de la traçabilité des délégations Owner et tests ; CI à contrôler ; fusion réservée au propriétaire.
- PR #266 vers `main` reste ouverte et hors périmètre. Aucune synchronisation ni fusion vers `main` n'est autorisée.

## Couverture récente
- PR #286 : test HTTP de `POST /staff/accounts/:id/reset-link` ; délégation `users`, hiérarchie des rangs et réponse `Cache-Control: no-store`.
- PR #287 : tests HTTP de `GET/POST /staff/owner/restores`. ADMIN refusé ; SUPERADMIN autorisé ; lecture/insertion SQL du journal et audit vérifiés ; aucune restauration exécutée.
- PR #288 : test HTTP de `POST /staff/accounts/:id/status` couvrant délégation `moderation`, sanctions RESTRICTED/BANNED, hiérarchie des rôles, refus d'auto-sanction et écritures/audits transactionnels.
- PR #289 : tests HTTP de `GET/POST /staff/owner/delegations` et `POST /staff/owner/delegations/revoke` : USER/MODERATOR/ADMIN refusés sans SQL ; SUPERADMIN autorisé ; module non délégable rejeté avant insertion. CI réussie.
- PR #290 : correction de la traçabilité des changements de délégation. `OWNER_DELEGATION_GRANT` et `OWNER_DELEGATION_REVOKE` sont écrits dans `ika_audit` dans la même transaction que la modification ; `RETURNING` évite de tracer les opérations sans changement. Tests HTTP renforcés et nouveau test PostgreSQL de rollback en cas d'échec du journal.

## Constat et portée
Avant PR #290, `owner-delegations.js` ne journalisait pas les attributions/retraits dans `ika_audit`, contrairement à `permission-grants.js`. L'attribution gardait `granted_by/granted_at`, mais le retrait supprimait la ligne sans historique durable. La correction proposée aligne la traçabilité sur le mécanisme existant des permissions nommées, sans changer les rôles, modules délégables ni contrôles d'accès.

## Limites
Les tests HTTP à mocks ne prouvent pas seuls les effets PostgreSQL. Le nouveau test PostgreSQL de PR #290 utilise uniquement `DATABASE_URL_TEST` et refuse une base dont le nom ne contient pas « test ». La preuve de restauration PostgreSQL reste à part et conditionnée à une base jetable identifiée et à une autorisation explicite.

## Prochaine étape
Contrôler le CI de la PR #290, corriger tout échec éventuel, puis poursuivre la matrice route→délégation→permission→service→SQL→audit sur les routes staff sensibles restantes sans dupliquer les scénarios fusionnés.

## Exclusions
Aucune migration, restauration hors base jetable identifiée et explicitement autorisée, accès/changement Render/Neon/production, secret, paiement/SMS réel, déploiement, fusion par l'agent ou modification de `main`.
