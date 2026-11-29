# Point d'entrée obligatoire

## Modèle de collaboration
Chaque compte IA est un agent généraliste, de même niveau et sans spécialisation attribuée. Un agent peut analyser, concevoir, coder, tester, auditer, documenter ou intégrer selon la tâche restante.

## Cycle d'une tâche
`À FAIRE` → `EN COURS` → éventuellement `EN PAUSE` → `EN RELAIS` → `EN COURS` → `EN REVUE` → `EN ATTENTE D'APPROBATION` → `FUSIONNÉE` → `VÉRIFIÉE`.

Un relais n'est possible que si l'agent en cours a explicitement déclaré sa pause ou sa fin de session. L'utilisateur désigne ensuite manuellement l'agent suivant.

## Avant de commencer
- Vérifier que personne d'autre ne travaille sur la même tâche/branche.
- Lire l'état Git, les derniers commits, le diff, les tests et les notes de relais.
- Ne pas recommencer une étape déjà validée.
- Ne pas supposer qu'une tâche est autorisée parce qu'elle figure dans le backlog : vérifier l'autorisation.

## Avant une pause
Mettre à jour `CURRENT_TASK.md` et `CURRENT_HANDOVER.md` avec :
- ce qui est terminé et vérifié ;
- ce qui reste à faire ;
- fichiers touchés ;
- branche, dernier commit et état du push ;
- tests exécutés et résultats ;
- erreurs, risques et décisions en attente ;
- prochaine action exacte.

Faire un commit intermédiaire et pousser la branche si cela est possible et autorisé. Si ce n'est pas possible, expliquer pourquoi et préserver les modifications locales sans les écraser.
