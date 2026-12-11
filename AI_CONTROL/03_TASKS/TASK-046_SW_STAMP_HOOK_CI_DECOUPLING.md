# TASK-046 — Découplage du hook Git, empreinte Service Worker et CI indépendante

## Objectif
Supprimer le couplage entre l'installation des dépendances npm et la configuration du hook Git, garantir que le hook calcule l'empreinte à partir de l'index réellement commité, et rendre les diagnostics CI indépendants.

## Constats audités
- La PR #243 a ajouté `prepare: node scripts/install-hooks.mjs`, exécuté par `npm install` et `npm ci`.
- Le Dockerfile devait copier `scripts/install-hooks.mjs` avant `npm ci`, sinon `MODULE_NOT_FOUND`.
- Le hook initial calculait depuis le répertoire de travail puis faisait `git add public/sw.js` ; des changements non indexés pouvaient ainsi être inclus ou représentés de façon incohérente.
- Les modifications faites par l'API GitHub ne déclenchent pas les hooks locaux.
- La CI séquentielle arrêtait les tests et Docker après un échec d'empreinte.

## Correction autorisée
1. Retirer `prepare`, conserver `npm run hooks:install` manuel.
2. Ajouter un mode `--staged` qui lit les blobs indexés, calcule l'empreinte et met à jour uniquement l'entrée d'index `public/sw.js`.
3. Tester qu'un fichier non indexé n'est ni hashé ni écrasé par le hook.
4. Exécuter empreinte, tests et Docker dans des jobs CI indépendants.
5. Retirer la copie de l'installateur du Dockerfile et son exception dans .dockerignore.
6. Documenter explicitement que l'API GitHub ne déclenche pas les hooks : le changement de `public/sw.js` doit accompagner le changement de ressource préchargée.
7. Conserver les dépendances et `package-lock.json` inchangés.

## État de livraison
- PR #249 ouverte en brouillon : https://github.com/bkontao-crypto/Ika-so/pull/249.
- HEAD code testé : `b81399d8f292ac15d030092cd91b4ac8f21a1359` ; run push #48818569034 réussi : 1 134/1 134 tests, empreinte et Docker réussis.
- Sur le HEAD documentaire `68f38f0694834a698d1e508e725b41c0b5f3ae0d`, runs push #48819208128 et pull_request #48819222057 réussis : 1 134/1 134 tests, empreinte et Docker verts.

## Critères d'acceptation
- `npm ci` n'appelle plus `scripts/install-hooks.mjs` et ne configure pas `core.hooksPath`.
- `npm run hooks:install` configure le hook volontairement.
- Le hook régénère l'empreinte à partir de l'index Git et met à jour l'entrée indexée de `public/sw.js`.
- Les modifications non indexées restent intactes et hors du commit.
- Le job d'empreinte, le job de tests et le job Docker s'exécutent indépendamment.
- Le build Docker n'a plus besoin du script d'installation du hook.
- CI entièrement verte sur le dernier SHA ; aucun merge ou déploiement par l'agent.

## Niveau et limites
Niveau C : changements de `package.json`, workflow CI et Dockerfile. Fusion réservée au propriétaire. Aucun changement production, Render, Neon, migration, donnée, secret ou dépendance.
