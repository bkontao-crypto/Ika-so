# Relais — 11/12/2026 — correction du build Docker Render

- Incident reproduit dans les logs fournis : `npm ci --omit=dev` lance `prepare`, mais `scripts/install-hooks.mjs` n'avait pas été copié dans l'image.
- Base de travail : `main` `9fb43587d79216460255041c81c4a30715cd6131`.
- Branche : `fix/render-docker-install-hooks-2026-12-11`.
- Modifications poussées : Dockerfile copie `scripts/install-hooks.mjs` avant `npm ci` ; CI construit désormais l'image Docker après les tests.
- PR : à ouvrir après vérification du diff.
- Prochaine action : contrôler le diff, ouvrir la PR et attendre la CI complète, notamment l'étape `Build production Docker image`.
- Aucun merge, déploiement Render, changement Neon, migration ou donnée de production.
