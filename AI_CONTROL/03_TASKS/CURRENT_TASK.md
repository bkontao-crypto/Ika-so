# Tâche courante — TASK-025 : matrice de sécurité des routes staff

- Date : 15/12/2026.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, HEAD `e9fd24a947d6f1ce7ec25f040bffb153de5c67e9`, PR #276 à #303 intégrées par le propriétaire.
- Branche active : `fix/task-025-referral-audit-atomicity-2026-12-15` pour rendre atomiques les mutations du programme d'apporteurs et leurs audits.
- Autorisation : EXEC-001 ACTIVE ; TASK-025 autorisée pour corrections réversibles, tests et documentation. Fusion réservée au propriétaire.
- Statut : EN COURS. PR #303 fusionnée par le propriétaire le 15/12/2026 à 06:39:06 UTC (merge commit `e9fd24a947d6f1ce7ec25f040bffb153de5c67e9`) ; CI #49480724413 réussie sur tests PostgreSQL, Docker et Service Worker. Nouveau lot : correction de l'atomicité entre les mutations du programme d'apporteurs et les événements d'audit pour `saveSettings`, `saveRate`, `decidePartner`, `decideCommission` et `decideDispute`. Tests unitaires ajoutés ; CI à contrôler. Matrice route→permission→service→SQL→audit exhaustive et preuve de restauration PostgreSQL jetable restent ouvertes.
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
PR #290 a corrigé la traçabilité des délégations Owner. PR #291 a ensuite rendu atomiques les journaux de sauvegarde/restauration et leurs audits, sans exécuter de sauvegarde/restauration réelle. Le contrôle manuel des incidents est corrigé par PR #292, la résolution par PR #293 et la création par PR #294. PR #295 a corrigé les quatre opérations du workflow des réclamations. PR #296 a corrigé `homeForms.handle` et `homeForms.remove`, qui écrivaient leur audit hors de la transaction métier. PR #297 a corrigé `partners.create`, `partners.update`, `partners.setStatus` et `partners.remove`, qui écrivaient leurs événements d'audit après la mutation, hors transaction commune. PR #298 a corrigé `advertiserApplications.decide` : statut, rôle éventuel, message STAFF et audit sont désormais atomiques. PR #300 a rendu atomiques la décision de mise à la une, la mutation de l'annonce et les audits. PR #301 a corrigé `premium-requests.js` : les validations/retraits d'étapes et les décisions de dossier/remboursement transmettent désormais le client transactionnel au journal de modération et propagent les erreurs. Le nouveau contrôle porte sur les décisions de commissions et de contestations du programme d'apporteurs.

## Limites
Les tests HTTP à mocks ne prouvent pas seuls les effets PostgreSQL. Le nouveau test PostgreSQL de PR #290 utilise uniquement `DATABASE_URL_TEST` et refuse une base dont le nom ne contient pas « test ». La preuve de restauration PostgreSQL reste à part et conditionnée à une base jetable identifiée et à une autorisation explicite.

- PR #291 : https://github.com/bkontao-crypto/Ika-so/pull/291 — fusionnée par le propriétaire dans `Nouvelle/Conception_de_sponsoring`. CI run #49463119455 réussie (test, Docker, Service Worker).

- PR #292 : `autoCheckIncidentsNow` transmet l'acteur au contrôle ; insertions et audit `INCIDENTS_CHECK_MANUAL` atomiques ; compteur `created` exact ; tests unitaires et HTTP. Fusionnée par le propriétaire, CI réussie.
- PR #293 : `resolveIncident` utilise une transaction commune pour la modification et `INCIDENT_RESOLVE`, avec audit uniquement sur transition réelle. Tests unitaires et HTTP ; CI réussie et PR fusionnée par le propriétaire.
- PR #294 : `createIncident` place l'insertion et `INCIDENT_CREATE` dans la même transaction ; fusionnée par le propriétaire.
- PR #295 : `assignComplaint`, `addComplaintComment`, `closeComplaint` et `resolveComplaint` regroupent modification métier et événement `COMPLAINT_*` dans une transaction ; CI réussie et PR fusionnée par le propriétaire.
- PR #296 : `homeForms.handle` et `homeForms.remove` regroupent la modification du message et l'événement `HOME_FORM_HANDLED` / `HOME_FORM_DELETED` dans une transaction ; tests unitaires de succès et rollback ajoutés. CI #49468173322 réussie ; fusionnée par le propriétaire le 15/12/2026 à 05:08:23 UTC.
- PR #297 : `partners.create`, `partners.update`, `partners.setStatus` et `partners.remove` regroupent les écritures métier et les événements `PARTNER_*` dans une transaction commune ; tests de succès et rollback d'audit ajoutés. CI #49469261268 réussie (tests, Docker, Service Worker) ; fusionnée par le propriétaire le 15/12/2026 à 05:16:39 UTC.
- PR #298 : `advertiserApplications.decide` regroupe statut, rôle éventuel, message STAFF et audit dans une transaction ; CI #49470035903 réussie (tests, Docker, Service Worker), fusionnée par le propriétaire.
- PR #299 : correction du lien d'accusé de réception dans la boîte de campagne ; CI #49472094225 réussie (tests, Docker, Service Worker), fusionnée par le propriétaire.
- PR #300 : `featuredRequests.decide` et `moderation.setFeatured` partagent une transaction ; CI #49474984015 réussie (tests, Docker, Service Worker), fusionnée par le propriétaire le 15/12/2026 à 06:01:37 UTC.
- PR #301 : les sept appels à `moderationAudit.log` du service Premium transmettent le client transactionnel et propagent les erreurs ; CI #49476057022 réussie sur les trois jobs, fusionnée par le propriétaire le 15/12/2026 à 06:21:23 UTC.
- PR #301 en préparation : les sept appels à `moderationAudit.log` du service Premium transmettent le client transactionnel et ne masquent plus les erreurs d'audit ; tests de transmission et propagation d'échec ajoutés.

## Prochaine étape
Contrôler la CI du lot d'atomicité des audits du programme d'apporteurs et corriger tout échec. Après fusion par le propriétaire, poursuivre la matrice route→délégation→permission→service→SQL→audit sur les opérations sensibles restantes sans dupliquer les scénarios fusionnés.

## Exclusions
Aucune migration, restauration hors base jetable identifiée et explicitement autorisée, accès/changement Render/Neon/production, secret, paiement/SMS réel, déploiement, fusion par l'agent ou modification de `main`.
