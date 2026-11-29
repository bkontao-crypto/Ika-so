# Carte de relais (à écraser après chaque étape)

Premier fichier à lire pour reprendre une tâche interrompue, même en fin de tâche. L'agent l'écrase (aucun historique ici, 25 lignes au plus), puis commit et push, après chaque étape terminée et avant de lancer la suivante.

- Tâche : TASK-008, lecture du journal financier et écran Owner Center (sans migration)
- Niveau d'accord : A (voir `02_RULES/AUTONOMY_LEVELS.md`)
- Agent et session : Claude (claude.ai, projet « Ika So »)
- Branche, PR, dernier commit poussé : `feature/task-008-journal-lecture` (empilée sur `docs/task-009-resync-fiches`, PR n°51 ouverte), PR à ouvrir, commit du verrou
- Lot en cours : 1 sur 1
- Étapes :
  - [x] verrou (PR n°51 seule ouverte, la mienne ; `main` au commit `14dc6c5`)
  - [ ] conventions lues (app.js, services, routes, Owner Center, tests)
  - [ ] service et routes de lecture
  - [ ] test PostgreSQL (droits, filtres, pagination, totaux par devise)
  - [ ] écran Owner Center et test statique
  - [ ] registre `APPROVALS.md`, backlog, fiche TASK-008
  - [ ] PR et contrôle `test`
- Prochaine action exacte : lire `server/app.js`, `server/routes/expirations.js`, `server/services/index.js`
- Modifications locales non poussées : aucune
- Tests : aucun exécuté (pas d'accès à PostgreSQL ni à `npm test`)
- Blocage ou décision attendue de l'utilisateur : aucun
- Dernière mise à jour (UTC) : 2026-11-29
