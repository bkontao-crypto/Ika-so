# Tâche courante — TASK-046 : découplage du hook Git, empreinte Service Worker et CI

- Date : 11/12/2026.
- Base : `main` au commit `84cdd817bd16f55e3b217ce288576f126dcba865`.
- Autorisation : niveau C ; accord explicite du propriétaire « Oui » après l'audit correctif global. Modifications de `package.json`, `.github/workflows/ci.yml` et `Dockerfile` préparées en PR ; fusion réservée au clic du propriétaire. Aucun déploiement, Render, Neon ou production.
- Branche active : `fix/sw-stamp-hook-ci-decoupling-2026-12-11`.
- PR #249 ouverte en brouillon : https://github.com/bkontao-crypto/Ika-so/pull/249 ; PR #248 / TASK-045 reste ouverte et distincte, sans modification de sa branche.
- HEAD code validé : `b81399d8f292ac15d030092cd91b4ac8f21a1359` ; run push #48818569034 réussi : 1 134/1 134 tests, empreinte et Docker réussis.
- HEAD documentaire vérifié : `68f38f0694834a698d1e508e725b41c0b5f3ae0d` ; run push #48819208128 et run PR #48819222057 réussis : 1 134/1 134 tests, empreinte et Docker réussis.
- Périmètre : supprimer le hook automatique du cycle npm ; garder l'installation manuelle ; calculer/régénérer l'empreinte depuis l'index Git ; préserver les changements non indexés ; exécuter empreinte, tests et Docker dans des jobs CI indépendants ; simplifier Docker et documenter le flux API GitHub.
- Fichiers concernés : `package.json`, `scripts/stamp-sw.mjs`, `.githooks/pre-commit`, `test/pre-commit-hook.test.js`, `.github/workflows/ci.yml`, `Dockerfile`, `.dockerignore`, `README.md` et suivis AI_CONTROL.
- Dépendances : aucune ajoutée ou modifiée ; `package-lock.json` reste inchangé.
- Tests locaux : non exécutés ; les contrôles GitHub ont été exécutés sur les deux SHA indiqués ci-dessus.
- Exclusions : aucune fusion, déploiement, migration, donnée, secret, Render, Neon ou production.
- Prochaine étape : attendre la décision du propriétaire sur la PR #249. Aucun merge ni déploiement par l'agent.
