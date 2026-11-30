# Carte de relais (à écraser après chaque étape)

Premier fichier à lire pour reprendre une tâche interrompue, même en fin de tâche. L'agent l'écrase (aucun historique ici, 25 lignes au plus), puis commit et push, après chaque étape terminée et avant de lancer la suivante.

- Tâche : aucune en cours. Dernière tâche : TASK-013, resynchronisation des fiches de suivi et proposition de la suite de l'ordonnance (documentation seule, niveau A), PR n°76 ouverte le 2026-11-30 à 22h37 UTC, à fusionner par le propriétaire
- Agent et session : Claude (chat claude.ai, 2026-11-30), sans exécution locale
- Branche, PR : `docs/task-013-resync-ordonnance` (depuis `main` `4b081ac`), PR n°76
- Étapes :
  - [x] verrou pris ; aucune autre PR ouverte ; `main` au commit `4b081ac`
  - [x] écart relevé : `ETAT_REPRISE_AGENT.md` et `SUIVI_EXECUTION.md` ignoraient ou contredisaient TASK-011 étapes 2 à 4 (PR n°62, n°64, n°65) et TASK-012 (PR n°68, n°71, n°72, n°74) ; le backlog n'avait pas de ligne TASK-012
  - [x] `ETAT_REPRISE_AGENT.md`, `SUIVI_EXECUTION.md`, `TASK_BACKLOG.md` (TASK-012 à TASK-018) et `APPROVALS.md` corrigés ; verrou et relais relâchés
  - [x] PR n°76 ouverte ; contrôle `test` : 2 contrôles réussis sur `9ff4cca` (conclusion relue via l'API, détail non lu)
  - [ ] fusion de la PR n°76 par le propriétaire
- Prochaine action exacte : le propriétaire fusionne la PR n°76, décide de la simulation de la reprise des commissions et choisit le lot suivant (TASK-014 à TASK-018) ; l'agent ne lance rien sans autorisation.
- Modifications locales non poussées : aucune
- Blocage ou décision attendue de l'utilisateur : fusion de la PR n°76 ; exécution du script de reprise (`docs/REPRISE_COMMISSIONS_JOURNAL.md`) ; choix du lot suivant ; formulations d'accord de TASK-012 étapes 1, 3 et 4 à confirmer pour `APPROVALS.md`
- Points d'attention pour l'agent entrant : documentation seule, aucun code ni migration touchés ; aucun `npm test` lancé par l'agent. Le script de reprise réutilise `referralJournal.sync`, refuse d'écrire si `referral_journal` est coupé et date l'écriture du jour de la reprise.
- Dernière mise à jour (UTC) : 2026-11-30
