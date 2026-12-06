# Tâche en cours — TASK-027 / contre-audit des accès staff

- Session : 06/12/2026.
- Statut : EN COURS — lot HTTP sur l'accès aux pièces justificatives Agence.
- Autorisation : EXEC-001 ACTIVE ; corrections réversibles, tests, documentation, branche dédiée, PR brouillon et CI autorisés. Pas de fusion par l'agent, déploiement ou action de production.
- Main vérifié : commit `2579b9822dd3c25ea9f980b71ad18f31e6ebb57e` ; PR #193 a été fusionnée par le propriétaire. CI PR #193 réussie sur le HEAD final : `npm ci`, `stamp-sw:check`, `npm test`.
- Lot #193 : test HTTP changement de rôle staff dans `test/p0-security-http.test.js`, USER/MODERATOR/ADMIN refusés et SUPERADMIN autorisé.
- Branche actuelle : `audit/task-027-agency-docs-http-2026-12-06`.
- Fichier modifié : `test/p0-owner-gates-http.test.js`. Le test P0-19 vérifie maintenant la garde `agencies`, puis `moderation.review`, puis `trust.agency_badge` pour les pièces AGENCE.
- Cas testés : agencies seul refusé ; agencies + moderation.review sans trust.agency_badge refusé ; permissions cumulées autorisées ; SUPERADMIN autorisé.
- Rapport : `AI_CONTROL/08_REPORTS/2026-12-05_TASK-027_CONTRE_AUDIT_ACCES_STAFF.md`.
- PR #194 ouverte en brouillon : https://github.com/bkontao-crypto/Ika-so/pull/194.
- HEAD test final actuel : `bf774a2ea2534801788ea11574142155f612e9b5` (ajout de la délégation agencies au cas de test qui isole le refus trust.agency_badge).
- CI du HEAD final : en attente ; les runs précédents sur le HEAD antérieur ne valident pas ce commit.
- Limite : service simulé, aucun accès SQL réel.
- Prochaine action : ouvrir PR brouillon, vérifier CI du HEAD complet, puis continuer la matrice routes staff.
- Exclusions : aucune fusion, aucun déploiement, aucune migration réelle, aucun accès Render/Neon/production, aucun secret, aucun appel fournisseur réel, aucune purge.