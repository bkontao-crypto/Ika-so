# Carte de relais (à écraser après chaque étape)

Premier fichier à lire pour reprendre une tâche interrompue, même en fin de tâche. L'agent l'écrase (aucun historique ici, 25 lignes au plus), puis commit et push, après chaque étape terminée et avant de lancer la suivante.


- Tâche : TASK-011 étape 2, migration 107 (règles et répartitions)
- Niveau d'accord : C
- Agent et session : Claude (claude.ai, projet « Ika So »)
- Branche, PR, dernier commit poussé : `feature/task-011-migration-107` (depuis `main` au commit `0be8804`), PR non créée
- Étapes :
  - [x] verrou posé (ce commit)
  - [ ] migration 107, retour arrière 107, test `test/split-rules-pg.test.js`
  - [ ] fiches : `APPROVALS.md`, backlog, fiche TASK-011, `ETAT_REPRISE_AGENT.md`, `LIVE.md`, `CURRENT_TASK.md`
  - [ ] PR créée par le propriétaire, contrôle `test` lu
- Prochaine action exacte : pousser la migration, le retour arrière et le test
- Modifications locales non poussées : migration, retour arrière et test écrits et essayés dans le bac à sable de l'agent (PostgreSQL 16), pas encore poussés
- Blocage ou décision attendue de l'utilisateur : aucun pour l'instant ; sauvegarde ou branche Neon avant tout déploiement de la 107
- Dernière mise à jour (UTC) : 2026-11-30
