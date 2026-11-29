# IKA SÔ — AI CONTROL PACK (version mise à jour)

Ce pack organise le travail de plusieurs comptes IA généralistes sur le dépôt Ika Sô.

## Règles essentielles
- Tous les agents sont généralistes : aucun rôle spécialisé ou permanent.
- Un seul agent actif/écrivain à la fois sur une tâche et sa branche.
- Le relais est autorisé uniquement lorsque l'agent actif passe explicitement en pause ou termine sa session.
- Le prochain agent est choisi manuellement par l'utilisateur. Aucun basculement automatique.
- L'agent qui reprend vérifie l'état réel du dépôt et continue exactement le travail restant.
- Aucune fusion sans approbation explicite de l'utilisateur.
- Aucune suppression/réinitialisation de données, de base ou de migrations sans autorisation explicite distincte.
- GitHub constitue la mémoire de travail partagée ; les fichiers `AI_CONTROL/` constituent le registre opérationnel.

## Démarrage
1. Lire `AI_CONTROL/00_START_HERE.md`.
2. Lire `AI_CONTROL/01_PROJECT/PROJECT_CONTEXT.md` et `AI_CONTROL/02_RULES/WORKING_RULES.md`.
3. Consulter `AI_CONTROL/03_TASKS/CURRENT_TASK.md`.
4. Si un agent précédent est en pause, lire `AI_CONTROL/04_HANDOVER/CURRENT_HANDOVER.md`.
5. Avant toute modification, confirmer la tâche et obtenir l'autorisation explicite requise.
6. Travailler sur une branche dédiée, tester, documenter et ouvrir une PR.
7. Attendre l'approbation humaine avant toute fusion.

Ce pack est un modèle à intégrer au dépôt. Sa création ne modifie pas automatiquement GitHub, Render ou Neon.
