# Tâche courante — TASK-046 : découplage du hook Git, empreinte Service Worker et CI

- Date : 11/12/2026.
- Base : `main` au commit `84cdd817bd16f55e3b217ce288576f126dcba865`.
- Autorisation : niveau C ; accord explicite du propriétaire « Oui » après l'audit correctif global. Modifications de `package.json`, `.github/workflows/ci.yml` et `Dockerfile` préparées en PR ; fusion réservée au clic du propriétaire. Aucun déploiement, Render, Neon ou production.
- Branche active : `fix/sw-stamp-hook-ci-decoupling-2026-12-11`.
- PR #248 / TASK-045 reste ouverte et distincte ; aucune modification de sa branche.
- Périmètre : supprimer le hook automatique du cycle npm ; garder l'installation manuelle ; calculer/régénérer l'empreinte depuis l'index Git ; préserver les changements non indexés ; exécuter empreinte, tests et Docker dans des jobs CI indépendants ; simplifier Docker et documenter le flux API GitHub.
- Fichiers concernés : `package.json`, `scripts/stamp-sw.mjs`, `.githooks/pre-commit`, `test/pre-commit-hook.test.js`, `.github/workflows/ci.yml`, `Dockerfile`, `.dockerignore`, `README.md` et suivis AI_CONTROL.
- Dépendances : aucune ajoutée ou modifiée ; `package-lock.json` reste inchangé.
- Tests locaux : non exécutés dans cet environnement ; CI requise pour test complet et build Docker.
- Exclusions : aucune fusion, déploiement, migration, donnée, secret, Render, Neon ou production.
- Prochaine étape : relire le diff, ouvrir une PR brouillon, contrôler les jobs indépendants et corriger uniquement sur preuve.
