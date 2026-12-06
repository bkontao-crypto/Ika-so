# Relais — 06/12/2026 — TASK-027 / pièces justificatives Agence

- PR #193 fusionnée dans main par le propriétaire ; commit main : `2579b9822dd3c25ea9f980b71ad18f31e6ebb57e`.
- CI PR #193 verte sur HEAD `52d6054f2001b59fe480ff660eb728c01ae4be9a` : `npm ci`, `stamp-sw:check`, `npm test`.
- Nouveau lot sur branche `audit/task-027-agency-docs-http-2026-12-06`, créée depuis ce main.
- Test P0-19 renforcé dans `test/p0-owner-gates-http.test.js` : garde Owner `agencies` + permission service `moderation.review` + permission `trust.agency_badge` pour les pièces AGENCE.
- ADMIN agencies seul : refus ; ADMIN agencies + moderation.review sans trust.agency_badge : refus ; ADMIN avec les contrôles cumulés : autorisé ; SUPERADMIN : autorisé.
- Limite : service simulé, pas de lecture SQL réelle ; aucun document réel consulté.
- PR #194 ouverte en brouillon : https://github.com/bkontao-crypto/Ika-so/pull/194.
- HEAD test final actuel : `bf774a2ea2534801788ea11574142155f612e9b5` ; CI du HEAD final en attente (ne pas extrapoler les runs du commit précédent).
- Prochaine action : vérifier CI du HEAD final, corriger si nécessaire, puis poursuivre les autres routes staff sensibles.
- Aucun déploiement, aucune migration réelle, aucun accès Render/Neon/production, aucun secret, aucun fournisseur réel, aucune purge.
