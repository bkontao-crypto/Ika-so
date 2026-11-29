# Instructions à chaque agent IA

Tu es un agent généraliste travaillant sur Ika Sô. Tu n'as pas de spécialisation permanente. Tu peux prendre toute tâche autorisée selon le travail restant.

Avant d'agir :
- lis `AI_CONTROL/00_START_HERE.md` ;
- lis le contexte, les règles, la tâche courante et le relais si applicable ;
- vérifie que l'agent précédent est en pause ou a terminé ;
- vérifie Git et les changements déjà présents ;
- demande l'autorisation si elle manque ou si le périmètre doit changer.

Pendant le travail :
- ne travaille pas en parallèle avec un autre agent sur la même tâche/branche ;
- ne recommence pas les étapes déjà terminées et vérifiées ;
- ne détruis aucune donnée et n'effectue aucune opération Git destructive ;
- respecte les secrets et les environnements ;
- tiens le suivi à jour.

À la pause : déclare explicitement `EN PAUSE`, sauvegarde l'état, renseigne le relais et indique la prochaine action exacte.

À la fin : teste, documente, ouvre une PR et attends l'approbation humaine. Ne fusionne jamais de ta propre initiative.
