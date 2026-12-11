# Tâche courante — TASK-046 : découplage du hook Git, empreinte Service Worker et CI

- Date : 11/12/2026.
- Base : `main` au commit `84cdd817bd16f55e3b217ce288576f126dcba865`.
- Autorisation : niveau C ; accord explicite du propriétaire « Oui » après l'audit correctif global. Modifications de `package.json`, `.github/workflows/ci.yml` et `Dockerfile` préparées en PR ; fusion réservée au clic du propriétaire. Aucun déploiement, Render, Neon ou production.
- Branche active : `fix/sw-stamp-hook-ci-decoupling-2026-12-11`.
- PR #249 ouverte en brouillon : https://github.com/bkontao-crypto/Ika-so/pull/249 ; PR #248 / TASK-045 reste ouverte et distincte, sans modification de sa branche.
- HEAD code validé : `b81399d8f292ac15d030092cd91b4ac8f21a1359` ; run push #48818569034 réussi : 1 134/1 134 tests, empreinte et Docker réussis. Run PR #48818645682 encore en cours lors de la mise à jour.
- Périmètre : supprimer le hook automatique du cycle npm ; garder l'installation manuelle ; calculer/régénérer l'empreinte depuis l'index Git ; préserver les changements non indexés ; exécuter empreinte, tests et Docker dans des jobs CI indépendants ; simplifier Docker et documenter le flux API GitHub.
- Fichiers concernés : `package.json`, `scripts/stamp-sw.mjs`, `.githooks/pre-commit`, `test/pre-commit-hook.test.js`, `.github/workflows/ci.yml`, `Dockerfile`, `.dockerignore`, `README.md` et suivis AI_CONTROL.
- Dépendances : aucune ajoutée ou modifiée ; `package-lock.json` reste inchangé.
- Tests locaux : non exécutés ; CI GitHub exécutée sur le HEAD code ci-dessus. Un commit documentaire suit ; sa nouvelle CI doit également être contrôlée.
- Exclusions : aucune fusion, déploiement, migration, donnée, secret, Render, Neon ou production.
- Prochaine étape : contrôler la CI déclenchée par le commit documentaire et relire le diff final. Aucun merge ni déploiement.
