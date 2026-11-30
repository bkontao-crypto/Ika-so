# Carte de relais (à écraser après chaque étape)

Premier fichier à lire pour reprendre une tâche interrompue, même en fin de tâche. L'agent l'écrase (aucun historique ici, 25 lignes au plus), puis commit et push, après chaque étape terminée et avant de lancer la suivante.


- Tâche : TASK-011, correctifs de l'étape 1 (trois points de `server/lib/split-rules.js`), `EN COURS`
- Niveau d'accord : A
- Agent et session : Claude (claude.ai, projet « Ika So »)
- Branche, PR : `fix/task-011-regles-validation` (depuis `main` au commit `ae69d81`, dernier commit `6c6b532`) ; PR non encore créée : le formulaire de création attend le clic « Submit » de l'utilisateur
- Étapes :
  - [x] verrou (aucune PR ouverte, `main` au commit `ae69d81`, PR n°59 fusionnée)
  - [x] correctifs et tests écrits (3 nouveaux tests dans `test/split-rules.test.js`), NON EXÉCUTÉS
  - [ ] création de la PR par l'utilisateur, puis contrôle `test` (l'agent ne peut pas lancer `npm test`)
  - [ ] fiches : `APPROVALS.md`, backlog, puis remise de `CURRENT_TASK.md` et de ce fichier à « aucune tâche active »
- Prochaine action exacte : après la création de la PR, lire le contrôle `test` ; corriger si échec ; sinon terminer les fiches
- Modifications locales non poussées : aucune
- Blocage ou décision attendue de l'utilisateur : cliquer « Submit » sur le formulaire de création de la PR
- Dernière mise à jour (UTC) : 2026-11-30
