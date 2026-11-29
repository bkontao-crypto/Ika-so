# Carte de relais (à écraser après chaque étape)

Premier fichier à lire pour reprendre une tâche interrompue, même en fin de tâche. L'agent l'écrase (aucun historique ici, 25 lignes au plus), puis commit et push, après chaque étape terminée et avant de lancer la suivante.


- Tâche : TASK-011 étape 1, règles pures du moteur de répartition (sans migration)
- Niveau d'accord : A (voir `02_RULES/AUTONOMY_LEVELS.md`)
- Agent et session : Claude Code (session du 2026-11-29 soir), autorisation « CONTINUER TASK-011 étape 1 »
- Branche, PR, dernier commit poussé : `feature/task-011-regles-repartition` (depuis `main` au commit `8cb12e5`), PR à ouvrir, dernier commit : verrou
- Étapes :
  - [x] verrou et carte de relais
  - [ ] `server/lib/split-rules.js` et `test/split-rules.test.js`
  - [ ] `npm test` sur PostgreSQL 16 local
  - [ ] fiches : `APPROVALS.md`, backlog, fiche TASK-011, `SUIVI_EXECUTION.md`, `ETAT_REPRISE_AGENT.md`
- Prochaine action exacte : écrire les règles pures
- Modifications locales non poussées : aucune
- Blocage ou décision attendue de l'utilisateur : aucun
- Dernière mise à jour (UTC) : 2026-11-29
