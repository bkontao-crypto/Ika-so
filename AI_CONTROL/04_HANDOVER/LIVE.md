# Carte de relais (à écraser après chaque étape)

Premier fichier à lire pour reprendre une tâche interrompue, même en fin de tâche. L'agent l'écrase (aucun historique ici, 25 lignes au plus), puis commit et push, après chaque étape terminée et avant de lancer la suivante.


- Tâche : TASK-010, débordement en largeur de l'écran Journal financier (constaté par la recette du 2026-11-29)
- Niveau d'accord : A (voir `02_RULES/AUTONOMY_LEVELS.md`)
- Agent et session : Claude Code (session du 2026-11-29 soir), autorisation par formulaire « Corriger maintenant »
- Branche, PR, dernier commit poussé : `fix/task-010-journal-debordement` (depuis `main` au commit `b2c5472`), PR à ouvrir, dernier commit : verrou
- Étapes :
  - [x] verrou et carte de relais
  - [ ] correctif `public/js/owner/v-journal.js` et test `test/journal-ecran.test.js`
  - [ ] `npm test` sur PostgreSQL 16 local, revérification navigateur (clair, sombre, mobile)
  - [ ] fiches : `APPROVALS.md`, backlog, `SUIVI_EXECUTION.md`, `ETAT_REPRISE_AGENT.md`, `docs/JOURNAL_FINANCIER.md`
- Prochaine action exacte : corriger le bloc du tableau dans `v-journal.js`
- Modifications locales non poussées : aucune
- Blocage ou décision attendue de l'utilisateur : aucun
- Dernière mise à jour (UTC) : 2026-11-29
