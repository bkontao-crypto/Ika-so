# Carte de relais (à écraser après chaque étape)

Premier fichier à lire pour reprendre une tâche interrompue, même en fin de tâche. L'agent l'écrase (aucun historique ici, 25 lignes au plus), puis commit et push, après chaque étape terminée et avant de lancer la suivante.


- Tâche : aucune tâche active. TASK-011 correctifs de l'étape 1 (PR n°60) : fusionnés avec cette PR ; étape 1 (PR n°59) fusionnée.
- Niveau d'accord : sans objet
- Agent et session : Claude (claude.ai, projet « Ika So »), fin de tâche déclarée
- Branche, PR, dernier commit poussé : `fix/task-011-regles-validation` (depuis `main` au commit `ae69d81`), PR n°60
- Étapes :
  - [x] correctifs et 3 tests dans `server/lib/split-rules.js` et `test/split-rules.test.js`
  - [x] contrôle `test` de la PR : 2 contrôles réussis sur le commit `19cb8f6` (code et tests), relu par l'agent ; l'agent n'a pas lancé `npm test` lui-même
  - [x] fiches : `APPROVALS.md`, backlog
  - [ ] fusion de la PR n°60
  - [ ] étape 2 (migration 107) : autorisation de niveau C attendue
- Prochaine action exacte : aucune sans autorisation du propriétaire
- Modifications locales non poussées : aucune
- Blocage ou décision attendue de l'utilisateur : fusion de la PR n°60 ; autorisation de niveau C pour l'étape 2
- Dernière mise à jour (UTC) : 2026-11-30
