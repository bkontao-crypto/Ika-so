# Tâche courante — TASK-025, lot 4 : changements de rôles staff

- Date : 11/12/2026.
- Base : `main` au commit `6604af71a0fff9baf1d8e71b8fc3f432a7ac829c` (PR #246 fusionnée).
- Autorisation : EXEC-001 ACTIVE ; corrections réversibles, tests et documentation sur branche dédiée. Aucun merge par l'agent, déploiement, accès Render/Neon/production, secret, paiement réel ni restauration de production.
- Lot 3 clôturé : PR #246 fusionnée ; CI #5036 et #5037 réussies. Le test de sauvegarde utilise une DB et un exécuteur simulés ; aucune restauration PostgreSQL réelle.
- Branche active : `audit/task-025-batch-4-staff-roles-2026-12-11`.
- Test ajouté : `test/staff-role-access-http.test.js`, vrai routeur `buildRoutes` et vrai service `createModeration`.
- Scénarios couverts : ADMIN/MODERATOR refusés avant transaction ; SUPERADMIN titulaire peut modifier un autre compte avec audit ; auto-modification refusée ; troisième emplacement Superadmin refusé.
- Commits de test : `c496d3f96b3363eaf89c08eeecc217059b9657d9` puis correction de fixture `89384e793fb36d30cd661d0ad95f34d84fac565e`.
- Tests locaux : non exécutés. CI requise ; résultat non encore connu.
- Prochaine étape : ouvrir/contrôler la PR et la CI, corriger uniquement sur preuve. Aucun merge sans approbation distincte du propriétaire.
