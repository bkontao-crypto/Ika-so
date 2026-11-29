# Relais : pointeur et contrôle d'entrée

La fiche de relais active est **`ETAT_REPRISE_AGENT.md`** (racine du dépôt), au format de `DIRECTIVE_GENERALE_AGENT_IA_ECONOME_EN_TOKENS.md`. Ce fichier ne contient aucun état : ne pas y recopier la fiche, pour éviter deux vérités.

- Statut du relais : voir la fiche de reprise et `AI_CONTROL/03_TASKS/CURRENT_TASK.md`.
- Agent suivant : choisi manuellement par l'utilisateur, jamais automatiquement.
- Modèle des éléments à retrouver dans la fiche : `HANDOVER_TEMPLATE.md`.

## Vérification obligatoire par l'agent entrant
- [ ] Confirmer que l'agent précédent est bien en pause ou en fin de session.
- [ ] Vérifier la branche, `git status`, le diff, les derniers commits, les PR ouvertes.
- [ ] Lire les changements déjà réalisés avant de modifier.
- [ ] Vérifier les tests et résultats annoncés (réussi, échoué, non exécuté).
- [ ] Confirmer le périmètre et les autorisations déjà accordés (`CURRENT_TASK.md`, `APPROVALS.md`).
- [ ] Reprendre uniquement les éléments restants.
- [ ] Mettre à jour la ligne de l'agent dans le tableau de bord de `TASK_BACKLOG.md`.
