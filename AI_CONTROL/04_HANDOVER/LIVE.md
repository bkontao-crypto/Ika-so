# Relais — 11/12/2026 — correction du build Docker Render

- Incident : `npm ci --omit=dev` lance `prepare`, mais `scripts/install-hooks.mjs` n'était pas dans l'image.
- Cause secondaire repérée pendant le correctif : `.dockerignore` excluait entièrement `scripts`. La règle a été ajustée pour ne conserver que `scripts/install-hooks.mjs` dans le contexte Docker.
- Base : `main` `9fb43587d79216460255041c81c4a30715cd6131`.
- Branche : `fix/render-docker-install-hooks-2026-12-11`.
- PR : [#245](https://github.com/bkontao-crypto/Ika-so/pull/245), ouverte.
- Modifications : Dockerfile, .dockerignore, CI (construction réelle de l'image) et présents fichiers de relais.
- Prochaine action : contrôler la CI du dernier HEAD de la PR, en particulier `Build production Docker image`.
- Aucun merge, déploiement Render, changement Neon, migration ou donnée de production.
