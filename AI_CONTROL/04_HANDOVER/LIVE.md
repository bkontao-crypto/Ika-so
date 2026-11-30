# Carte de relais (à écraser après chaque étape)

Premier fichier à lire pour reprendre une tâche interrompue, même en fin de tâche. L'agent l'écrase (aucun historique ici, 25 lignes au plus), puis commit et push, après chaque étape terminée et avant de lancer la suivante.

- Tâche : TASK-013, resynchronisation des fiches de suivi et proposition de la suite de l'ordonnance (documentation seule)
- Niveau d'accord : A
- Agent et session : Claude (chat claude.ai, 2026-11-30), sans exécution locale
- Branche, PR, dernier commit poussé : `docs/task-013-resync-ordonnance` (depuis `main` `4b081ac`), PR à ouvrir
- Étapes :
  - [x] verrou pris ; aucune PR ouverte ; `main` au commit `4b081ac`
  - [x] écart relevé : `ETAT_REPRISE_AGENT.md` et `SUIVI_EXECUTION.md` ignorent ou contredisent TASK-011 étapes 2 à 4 (PR n°62, n°64, n°65 fusionnées le 30/11) et TASK-012 (PR n°68, n°71, n°72, n°74) ; le backlog n'a pas de ligne TASK-012
  - [ ] corriger `ETAT_REPRISE_AGENT.md`, `SUIVI_EXECUTION.md`, `TASK_BACKLOG.md`, `APPROVALS.md`
  - [ ] relâcher le verrou et le relais, ouvrir la PR, lire le contrôle `test`
- Prochaine action exacte : corriger les quatre fichiers de suivi
- Modifications locales non poussées : aucune
- Blocage ou décision attendue de l'utilisateur : aucun
- Dernière mise à jour (UTC) : 2026-11-30
