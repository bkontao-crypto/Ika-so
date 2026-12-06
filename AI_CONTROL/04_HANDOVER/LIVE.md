# Relais — 06/12/2026 — TASK-027 / matrice HTTP des accès staff

- Base vérifiée : `main` au commit `f251f196366c0bba1f2228d4208dfcc9f135498a` ; aucune PR ouverte au début de la session.
- Branche de travail : `audit/task-027-staff-role-http-2026-12-06`.
- Lot ajouté : test HTTP de `POST /staff/accounts/:id/role` dans `test/p0-security-http.test.js`.
- Règle vérifiée au niveau HTTP : USER, MODERATOR et ADMIN sont refusés ; SUPERADMIN peut atteindre le service. Le service est simulé dans ce test.
- Invariants de service (slots Superadmin, dernier titulaire, verrou transactionnel, audit) restent couverts séparément ; ce lot ne les remplace pas.
- Commit initial : `34b751ce25e6f10e7c4d46355afdc83cd6acc5c7`.
- Documentation de TASK-027 et rapport mis à jour sur la branche.
- CI sur le HEAD final : non encore confirmée.
- PR #193 ouverte en brouillon : https://github.com/bkontao-crypto/Ika-so/pull/193. Sur le commit test initial, `npm ci` et `stamp-sw:check` sont réussis ; `npm test` était encore en cours au dernier contrôle. Vérifier la CI du HEAD final.
- Aucune fusion, aucun déploiement, aucune migration réelle, aucun accès production/Render/Neon, aucun secret, aucune purge.
