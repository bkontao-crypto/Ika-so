# Tâche courante — correction du build Docker Render

- Date : 11/12/2026.
- Dépôt : `bkontao-crypto/Ika-so`.
- Base : `main` au commit `9fb43587d79216460255041c81c4a30715cd6131`.
- Incident : déploiement Render du commit `8c9b9ede96d9c98ad8ab28208d9c0cbc6daec101` échoue pendant `npm ci --omit=dev` ; le script `prepare` appelle `scripts/install-hooks.mjs` avant que ce fichier existe dans l'image Docker.
- Autorisation : le propriétaire a explicitement autorisé la correction technique. Niveau C : Dockerfile, .dockerignore et workflow CI modifiés ; aucune fusion ni action Render/production effectuée.
- Branche : `fix/render-docker-install-hooks-2026-12-11`.
- PR : [#245](https://github.com/bkontao-crypto/Ika-so/pull/245), ouverte.
- Changements : copie ciblée de `scripts/install-hooks.mjs` avant `npm ci` ; ajustement de `.dockerignore` pour inclure uniquement ce script ; ajout à la CI d'un vrai `docker build`.
- Vérifications attendues : CI complète (npm ci, stamp-sw:check, npm test) et construction de l'image Docker. Run #5016 a démarré sur le premier HEAD ; le HEAD a ensuite été complété pour corriger l'exclusion `scripts` par .dockerignore, donc attendre le contrôle du dernier HEAD.
- Limites : aucune migration, donnée, secret, variable Render/Neon, déploiement ou changement de configuration de production.
- Après CI réussie : fusion et déploiement Render restent soumis à l'approbation distincte requise pour ce changement de niveau C ; le propriétaire effectue le déploiement Render.
