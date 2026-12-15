# Tâche courante — TASK-025 : matrice de sécurité des routes staff

- Date : 15/12/2026.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, intégrant désormais les PR #290 et #291 fusionnées par le propriétaire.
- Branche active : `audit/task-025-incident-creation-audit-atomicity-2026-12-15`.
- Autorisation : EXEC-001 ACTIVE ; TASK-025 autorisée pour corrections réversibles, tests et documentation. Fusion réservée au propriétaire.
- Statut : EN COURS. PR #276 à #293 fusionnées dans la branche de test. PR #292 : CI run #49464046342 réussie sur test, Docker et Service Worker ; fusionnée par le propriétaire (commit `506ad6aba69bd4db5ab4ba912139a64754c20b3c`). PR #293 : résolution d'incident et audit dans la même transaction ; audit uniquement sur transition réelle ; tests unitaires et HTTP. CI #49465489123 réussie (tests, Docker, Service Worker), fusionnée par le propriétaire le 15/12/2026 à 04:46:48 UTC (commit `44af3afcfde2dab08d743c130916166e463ff94a`). Nouveau lot : création d'incident et audit dans une transaction commune, avec test de rollback. Matrice exhaustive et preuve de restauration PostgreSQL jetable restent ouvertes.
- Un seul agent écrivain sur cette tâche.

## État de référence
- PR #288 : https://github.com/bkontao-crypto/Ika-so/pull/288 — fusionnée par le propriétaire le 15/12/2026 à 04:04:09 UTC ; commit `bdf583d55da92dfcefa643d0fcd8252f960323e6`.
- PR #289 : https://github.com/bkontao-crypto/Ika-so/pull/289 — fusionnée par le propriétaire le 15/12/2026 à 04:11:50 UTC ; commit de fusion `6d3fc994762712ce83cba7e87438c42610b6a2cc`. CI runs #49460521591 et #49460523852 réussis (test, docker, service-worker).
- PR #290 : https://github.com/bkontao-crypto/Ika-so/pull/290 — fusionnée par le propriétaire le 15/12/2026 à 04:22:50 UTC ; commit de fusion `da39b89d1f488337e48f737b1a7418061ac601c0`. CI runs #49461683206 et #49461686914 réussis sur test, docker et service-worker.
- PR #266 vers `main` reste ouverte et hors périmètre. Aucune synchronisation ni fusion vers `main` n'est autorisée.

## Couverture récente
- PR #286 : test HTTP de `POST /staff/accounts/:id/reset-link` ; délégation `users`, hiérarchie des rangs et réponse `Cache-Control: no-store`.
- PR #287 : tests HTTP de `GET/POST /staff/owner/restores`. ADMIN refusé ; SUPERADMIN autorisé ; lecture/insertion SQL du journal et audit vérifiés ; aucune restauration exécutée.
- PR #288 : test HTTP de `POST /staff/accounts/:id/status` couvrant délégation `moderation`, sanctions RESTRICTED/BANNED, hiérarchie des rôles, refus d'auto-sanction et écritures/audits transactionnels.
- PR #289 : tests HTTP de `GET/POST /staff/owner/delegations` et `POST /staff/owner/delegations/revoke` : USER/MODERATOR/ADMIN refusés sans SQL ; SUPERADMIN autorisé ; module non délégable rejeté avant insertion. CI réussie.
- PR #290 : correction fusionnée de la traçabilité des changements de délégation. `OWNER_DELEGATION_GRANT` et `OWNER_DELEGATION_REVOKE` sont écrits dans `ika_audit` dans la même transaction que la modification ; `RETURNING` évite de tracer les opérations sans changement. Tests HTTP et PostgreSQL présents ; CI réussie.

## Constat et portée
PR #290 a corrigé la traçabilité des délégations Owner. PR #291 a ensuite rendu atomiques les journaux de sauvegarde/restauration et leurs audits, sans exécuter de sauvegarde/restauration réelle. Le contrôle manuel des incidents est corrigé par PR #292. La résolution d'incident et son audit sont corrigés par PR #293. Le nouveau contrôle porte sur `createIncident`, qui insérait la ligne puis écrivait l'audit hors transaction.

## Limites
Les tests HTTP à mocks ne prouvent pas seuls les effets PostgreSQL. Le nouveau test PostgreSQL de PR #290 utilise uniquement `DATABASE_URL_TEST` et refuse une base dont le nom ne contient pas « test ». La preuve de restauration PostgreSQL reste à part et conditionnée à une base jetable identifiée et à une autorisation explicite.

- PR #291 : https://github.com/bkontao-crypto/Ika-so/pull/291 — fusionnée par le propriétaire dans `Nouvelle/Conception_de_sponsoring`. CI run #49463119455 réussie (test, Docker, Service Worker).

- PR #292 : `autoCheckIncidentsNow` transmet l'acteur au contrôle ; insertions et audit `INCIDENTS_CHECK_MANUAL` atomiques ; compteur `created` exact ; tests unitaires et HTTP. Fusionnée par le propriétaire, CI réussie.
- PR #293 : `resolveIncident` utilise une transaction commune pour la modification et `INCIDENT_RESOLVE`, avec audit uniquement sur transition réelle. Tests unitaires et HTTP ; CI réussie et PR fusionnée par le propriétaire.
- Lot en cours : `createIncident` place l'insertion et `INCIDENT_CREATE` dans la même transaction. Tests unitaires d'atomicité/rollback et tests HTTP ADMIN/SUPERADMIN ajoutés.

## Prochaine étape
Ouvrir la PR du lot création d'incident vers `Nouvelle/Conception_de_sponsoring`, contrôler la CI et corriger tout échec. Continuer la matrice route→délégation→permission→service→SQL→audit sans dupliquer les scénarios fusionnés.

## Exclusions
Aucune migration, restauration hors base jetable identifiée et explicitement autorisée, accès/changement Render/Neon/production, secret, paiement/SMS réel, déploiement, fusion par l'agent ou modification de `main`.
