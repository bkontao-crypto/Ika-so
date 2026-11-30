# Carte de relais (à écraser après chaque étape)

Premier fichier à lire pour reprendre une tâche interrompue, même en fin de tâche. L'agent l'écrase (aucun historique ici, 25 lignes au plus), puis commit et push, après chaque étape terminée et avant de lancer la suivante.


- Tâche : TASK-011, correctifs de l'étape 1 (trois points de `server/lib/split-rules.js`), `EN COURS`
- Niveau d'accord : A
- Agent et session : Claude (claude.ai, projet « Ika So »)
- Branche, PR : `fix/task-011-regles-validation` (depuis `main` au commit `ae69d81`) ; PR en brouillon dès l'ouverture
- Étapes :
  - [x] verrou (aucune PR ouverte, `main` au commit `ae69d81`, PR n°59 fusionnée)
  - [ ] correctifs et tests dans `server/lib/split-rules.js` et `test/split-rules.test.js`
  - [ ] contrôle `test` de la PR (l'agent ne peut pas lancer `npm test`)
  - [ ] fiches : `APPROVALS.md`, backlog
- Prochaine action exacte : écrire les trois correctifs et leurs tests
- Modifications locales non poussées : aucune
- Blocage ou décision attendue de l'utilisateur : aucune pour l'instant
- Dernière mise à jour (UTC) : 2026-11-30
