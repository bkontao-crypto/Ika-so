# Claude : instructions pour ce dépôt

Les instructions complètes sont dans `AGENTS.md` : le lire en entier avant toute action, puis suivre `AI_CONTROL/00_START_HERE.md` et appliquer l'ordre permanent du propriétaire, `AI_CONTROL/02_RULES/ORDRE_PERMANENT_EXECUTION_ACCELEREE.md` (lecture obligatoire à chaque session).

Rappel minimal :
- Ne rien modifier sans autorisation de l'utilisateur pour le périmètre concerné.
- Vérifier qu'aucun autre agent n'est actif (verrou `AI_CONTROL/03_TASKS/CURRENT_TASK.md`, branches, PR ouvertes).
- Une branche et une PR par tâche ; jamais de fusion sans approbation explicite ; jamais de force-push.
- Aucune opération destructive sur les données ; migrations additives.
- Ne jamais déclarer une fonctionnalité terminée sans preuve technique ; rapporter les tests tels quels (réussi, échoué, non exécuté).
- Mettre à jour `ETAT_REPRISE_AGENT.md` et `CURRENT_TASK.md` à chaque pause ou fin de session.
