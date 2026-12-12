# Relais IKA SÔ — 12/12/2026 — reprise TASK-025

- Dépôt : bkontao-crypto/Ika-so.
- main vérifié : 87b726fbfdbcd1329a42e9112a0e01fb71dd944f.
- PR #256 / TASK-049 : fusionnée par le propriétaire ; CI post-fusion #48962221363 réussie (tests PostgreSQL, Docker, Service Worker).
- PR ouvertes au moment de la reprise : aucune.
- Autorisation : EXEC-001 ACTIVE pour corrections réversibles, tests et documentation sur branches dédiées.
- Branche de reprise : audit/task-025-matrix-reconciliation-2026-12-12.
- Aucun changement applicatif, SQL, migration, donnée, secret, Render, Neon ou production dans ce lot de recalage.

## État TASK-025
Le test test/staff-routes-guard.test.js du HEAD actuel attend 226 routes runtime, 225 déclarations statiques, 123 gardes explicites et 102 protections classées au niveau service. Les anciens chiffres 216/215 et 119/96 sont historiques et ne doivent plus être présentés comme actuels.

Le contrôle dynamique vérifie le refus des requêtes sans session (401) ; la partie statique détecte des gardes selon une heuristique. Il ne prouve pas les droits de chaque rôle, les effets SQL ni la confidentialité de toutes les réponses. test/p0-security-http.test.js contient déjà des tests HTTP ciblés à réutiliser avant d'ajouter des doublons.

## Suite opérationnelle
1. Cartographier les 225 déclarations depuis server/routes/index.js et identifier les tests HTTP déjà existants.
2. Prioriser pièces privées, rôles/délégations, sanctions, exports, paiements et MFA.
3. Ajouter des tests HTTP positifs/négatifs USER, MODERATOR, ADMIN sans délégation, ADMIN avec délégation et SUPERADMIN, selon les permissions réellement prévues.
4. Vérifier les effets et journaux au niveau service/SQL avec PostgreSQL isolé ; les mocks seuls ne suffisent pas.
5. Étudier la restauration uniquement sur une base PostgreSQL jetable distincte.

## Garde-fous
Aucune fusion par l'agent, aucun déploiement, aucune migration réelle, aucun accès/changement Render/Neon/production, aucun secret, aucun envoi/paiement réel et aucune restauration en production. Les fonctions commerciales restent désactivées par défaut. Les recettes navigateur/Android et les validations juridiques/APDP ne sont pas réputées faites par la CI.
