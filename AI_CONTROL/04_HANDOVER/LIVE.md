# Carte de relais (à écraser après chaque étape)

Premier fichier à lire pour reprendre une tâche interrompue, même en fin de tâche. L'agent l'écrase (aucun historique ici, 25 lignes au plus), puis commit et push, après chaque étape terminée et avant de lancer la suivante.

- Tâche : aucune tâche active après la fusion de la PR de l'étape 3 de TASK-011 (niveau C par prudence)
- Agent et session : Claude (claude.ai, projet « Ika So »), dernier à avoir travaillé
- Branche, PR : `feature/task-011-service-repartition` (depuis `main` au commit `e4fba2d`) ; tant que la PR est ouverte, elle sert de verrou
- Étapes de l'étape 3 :
  - [x] PR n°62 (migration 107) fusionnée, commit `e4fba2d`
  - [x] migration 108 et retour arrière, `server/services/revenue-split.js`, branchement dans `services/index.js` (`payments.js` inchangé), origine `SPLIT` du journal, `test/repartition-pg.test.js`
  - [x] fiches : TASK-011, `APPROVALS.md`, `ETAT_REPRISE_AGENT.md`
  - [ ] ligne TASK-011 du backlog (`TASK_BACKLOG.md`) et `scripts/rollback/LISEZ-MOI.md` (ordre 108, 107, 106) : non mis à jour, à faire après lecture du contrôle `test`
  - [ ] ouverture de la PR et lecture du contrôle `test`
- Prochaine action exacte : ouvrir la PR, lire le contrôle `test` ; s'il échoue, lire son journal et corriger sur cette branche ; s'il réussit, le propriétaire fusionne
- Modifications locales non poussées : aucune
- Tests : **aucun exécuté par l'agent** (pas d'accès à PostgreSQL ni à `npm test`) ; le code est écrit sans exécution
- Blocage ou décision attendue de l'utilisateur : valider la création de la PR (formulaire GitHub) ; fusion après contrôle `test`
- Dernière mise à jour (UTC) : 2026-11-30
