# Relais : pointeur et contrôle d'entrée

Deux fichiers portent le relais, chacun avec un rôle distinct :
- **`AI_CONTROL/04_HANDOVER/LIVE.md`** : la carte de relais d'une tâche en cours, mise à jour après chaque étape. À lire en premier.
- **`ETAT_REPRISE_AGENT.md`** (racine) : l'état durable du projet (décisions, points ouverts, prochaine tâche), au format de `DIRECTIVE_GENERALE_AGENT_IA_ECONOME_EN_TOKENS.md`.

Ce fichier ne contient aucun état : ne rien y recopier, pour éviter plusieurs vérités.

- Statut du relais : voir `LIVE.md` et `AI_CONTROL/03_TASKS/CURRENT_TASK.md`.
- Agent suivant : choisi manuellement par l'utilisateur, jamais automatiquement.
- Modèle des éléments à retrouver : `HANDOVER_TEMPLATE.md`.

## Vérification obligatoire par l'agent entrant
- [ ] Lire `LIVE.md`, puis le dernier commit de la branche de la tâche.
- [ ] Confirmer que l'agent précédent est bien en pause ou en fin de session.
- [ ] Vérifier la branche, `git status`, le diff, les derniers commits, les PR ouvertes.
- [ ] Lire les changements déjà réalisés avant de modifier.
- [ ] Vérifier les tests et résultats annoncés (réussi, échoué, non exécuté).
- [ ] Confirmer le périmètre, le niveau d'accord et les autorisations (`CURRENT_TASK.md`, `APPROVALS.md`).
- [ ] Reprendre uniquement les étapes non cochées, à partir de la prochaine action exacte.
- [ ] Mettre à jour la ligne de l'agent dans le tableau de bord de `TASK_BACKLOG.md`.
