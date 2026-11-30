# Carte de relais (à écraser après chaque étape)

Premier fichier à lire pour reprendre une tâche interrompue, même en fin de tâche. L'agent l'écrase (aucun historique ici, 25 lignes au plus), puis commit et push, après chaque étape terminée et avant de lancer la suivante.


- Tâche : aucune tâche active. TASK-011 étape 1 (règles pures du moteur de répartition) est fusionnée.
- Niveau d'accord : sans objet
- Agent et session : Claude Code (session du 2026-11-29 soir), fin de tâche déclarée
- Branche, PR, dernier commit poussé : `feature/task-011-regles-repartition` (depuis `main` au commit `8cb12e5`)
- Étapes :
  - [x] `server/lib/split-rules.js` et `test/split-rules.test.js` (8 tests)
  - [x] `npm test` 739/739 sur PostgreSQL 16 local
  - [x] fiches : `APPROVALS.md`, backlog, fiche TASK-011, `SUIVI_EXECUTION.md`, `ETAT_REPRISE_AGENT.md`
  - [ ] étape 2 (migration 107) : autorisation de niveau C attendue
- Prochaine action exacte : aucune sans autorisation du propriétaire
- Modifications locales non poussées : aucune
- Blocage ou décision attendue de l'utilisateur : fusion de la PR de l'étape 1 ; autorisation de niveau C pour l'étape 2
- Dernière mise à jour (UTC) : 2026-11-29
