# Carte de relais (à écraser après chaque étape)

Premier fichier à lire pour reprendre une tâche interrompue, même en fin de tâche. L'agent l'écrase (aucun historique ici, 25 lignes au plus), puis commit et push, après chaque étape terminée et avant de lancer la suivante.


- Tâche : aucune tâche active. TASK-012 étape 1 (portefeuilles, lecture des soldes) fusionnée (PR n°68), `RÉALISÉ, NON VÉRIFIÉ` par l'agent
- Niveau d'accord : sans objet
- Agent et session : Claude (chat claude.ai, 2026-11-30), session terminée après fusion
- Branche, PR, dernier commit poussé : `main` après fusion de la PR n°68 (branche `feature/task-012-portefeuilles-lecture`)
- Étapes :
  - [x] TASK-012 étape 1 : service, routes, test PostgreSQL, documentation, fusion (accord du propriétaire)
  - [ ] consigner le résultat chiffré de `npm test` local sur `main` (propriétaire : « déjà fait », nombre non communiqué)
  - [ ] TASK-012 étape 2 (migration 108 éventuelle, niveau C) ou étape 3 (écrans) : à autoriser
- Prochaine action exacte : aucune sans autorisation du propriétaire (étape 2 ou 3 de la fiche `AI_CONTROL/03_TASKS/TASK-012_PORTEFEUILLES.md`).
- Modifications locales non poussées : aucune
- Blocage ou décision attendue de l'utilisateur : choix entre étape 2 et étape 3 ; résultat chiffré des tests ; déploiement manuel Render (migrations 106 et 107, routes de portefeuille non en ligne)
- Points d'attention pour l'agent entrant : le test `test/wallet-lecture-pg.test.js` a été écrit sans exécution par l'agent (insertions SQL directes dans les tables des apporteurs et du journal) ; les commissions validées des apporteurs n'entrent pas dans le « disponible » avant l'étape 2 ; prochaine migration libre : 108.
- Dernière mise à jour (UTC) : 2026-11-30
