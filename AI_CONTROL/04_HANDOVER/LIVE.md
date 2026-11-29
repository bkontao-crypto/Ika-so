# Carte de relais (à écraser après chaque étape)

Premier fichier à lire pour reprendre une tâche interrompue, même en fin de tâche. L'agent l'écrase (aucun historique ici, 25 lignes au plus), puis commit et push, après chaque étape terminée et avant de lancer la suivante.

- Tâche : TASK-008, lecture du journal financier et écran Owner Center (sans migration)
- Niveau d'accord : A (voir `02_RULES/AUTONOMY_LEVELS.md`)
- Agent et session : Claude (claude.ai, projet « Ika So »)
- Branche, PR, dernier commit poussé : `feature/task-008-journal-lecture-code` (depuis `main` au commit `c4e2d0a`), PR à ouvrir, dernier commit : service et routes de lecture
- Lot en cours : 1 sur 1
- Étapes :
  - [x] verrou (PR n°52 fusionnée ; aucune PR ouverte ; `main` au commit `c4e2d0a`)
  - [x] conventions lues (app.js, services, routes d'expirations, routes/index.js, Owner Center, tests de garde)
  - [x] service `server/services/financial-journal.js` et routes `server/routes/economy-journal.js`
  - [ ] branchement dans `server/services/index.js` et `server/app.js`, test `api-links`
  - [ ] test PostgreSQL (droits, filtres, pagination, totaux par devise)
  - [ ] écran Owner Center `v-journal.js`, menu, test statique
  - [ ] registre `APPROVALS.md`, backlog, fiche TASK-008, `ETAT_REPRISE_AGENT.md`
  - [ ] PR et contrôle `test`
- Prochaine action exacte : brancher `createFinancialJournal` dans `server/services/index.js`, monter les routes dans `server/app.js`, ajouter le fichier de routes à `test/api-links.test.js`
- Modifications locales non poussées : aucune
- Tests : aucun exécuté (pas d'accès à PostgreSQL ni à `npm test`)
- Blocage ou décision attendue de l'utilisateur : aucun
- Dernière mise à jour (UTC) : 2026-11-29
