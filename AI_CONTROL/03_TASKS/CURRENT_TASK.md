# Tâche en cours — TASK-027 / contre-audit des accès staff

- Agent : ChatGPT, session du 06/12/2026.
- Statut : EN COURS — lot HTTP ciblé sur la modification des rôles staff.
- Autorisation : EXEC-001 ACTIVE ; corrections réversibles, tests, documentation, branche dédiée, PR brouillon et CI autorisés. Aucune fusion, aucun déploiement, aucune opération de production, aucun secret.
- Branche : `audit/task-027-staff-role-http-2026-12-06`, créée depuis `main` au commit `f251f196366c0bba1f2228d4208dfcc9f135498a`.
- Commit test : `34b751ce25e6f10e7c4d46355afdc83cd6acc5c7`.
- Fichier modifié : `test/p0-security-http.test.js` — test de `POST /staff/accounts/:id/role` : USER/MODERATOR/ADMIN refusés, SUPERADMIN autorisé à atteindre le service.
- Fiche de tâche : `AI_CONTROL/03_TASKS/TASK-027_CONTRE_AUDIT_ACCES_STAFF.md`.
- Rapport : `AI_CONTROL/08_REPORTS/2026-12-05_TASK-027_CONTRE_AUDIT_ACCES_STAFF.md`.
- CI : non encore confirmée sur le HEAD final ; ne pas déclarer le test réussi.
- Limite : test HTTP avec services simulés ; invariants réels du service restent testés séparément.
- PR : #193 ouverte en brouillon. CI sur le HEAD test initial : `npm ci` et `stamp-sw:check` réussis ; `npm test` encore en cours au dernier contrôle. Vérifier la CI sur le HEAD final après les mises à jour documentaires.
- Exclusions : aucune fusion, aucun déploiement, aucune migration appliquée, aucun accès/changement Render/Neon/production, aucun secret, aucun appel réel fournisseur, aucune purge.