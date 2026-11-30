# Carte de relais (à écraser après chaque étape)

Premier fichier à lire pour reprendre une tâche interrompue, même en fin de tâche. L'agent l'écrase (aucun historique ici, 25 lignes au plus), puis commit et push, après chaque étape terminée et avant de lancer la suivante.


- Tâche : aucune tâche active. TASK-011 étape 2 (migration 107) fusionnée avec sa PR ; étapes 3 et 4 `À PROPOSER`.
- Niveau d'accord : sans objet
- Agent et session : Claude (claude.ai, projet « Ika So »), fin de tâche déclarée
- Branche, PR, dernier commit poussé : `feature/task-011-migration-107` (depuis `main` au commit `0be8804`), PR de l'étape 2
- Étapes :
  - [x] migration 107, retour arrière 107, test `test/split-rules-pg.test.js`
  - [x] essais locaux de l'agent (PostgreSQL 16) : `npm test` 743/743, `stamp-sw:check` à jour ; 107 appliquée deux fois, retour arrière deux fois, réappliquée
  - [x] fiches : `APPROVALS.md`, backlog, fiche TASK-011, `ETAT_REPRISE_AGENT.md`
  - [ ] contrôle `test` de la PR : à lire après sa création
  - [ ] déploiement de la 107 : non fait ; sauvegarde ou branche Neon avant
- Prochaine action exacte : aucune sans autorisation du propriétaire (étape 3 de TASK-011 `À PROPOSER`)
- Modifications locales non poussées : aucune
- Blocage ou décision attendue de l'utilisateur : fusion de la PR de l'étape 2 (niveau C, par lui) ; autorisation pour l'étape 3
- Dernière mise à jour (UTC) : 2026-11-30
