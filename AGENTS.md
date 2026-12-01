# Instructions pour les agents IA (Ika Sô)

Ce dépôt est travaillé successivement par plusieurs agents IA généralistes (Claude, ChatGPT/Codex, autres). GitHub est la mémoire commune.

## À faire avant toute action
1. Lire `AI_CONTROL/00_START_HERE.md` (ordre de lecture, statuts, verrou, précédence des documents).
2. Lire `AI_CONTROL/02_RULES/ORDRE_PERMANENT_EXECUTION_ACCELEREE.md` : ordre permanent du propriétaire (méthode, ordre des lots, qualité exigée, rapport de fin de session). À appliquer à chaque session ; il complète les règles ci-dessous sans en lever aucune.
3. Lire `AI_CONTROL/04_HANDOVER/LIVE.md` (carte de relais), `AI_CONTROL/03_TASKS/CURRENT_TASK.md`, puis `ETAT_REPRISE_AGENT.md`.
4. Vérifier qu'aucun autre agent n'est actif : branches de tâche, PR ouvertes, commits récents.
5. Ne rien modifier sans autorisation de l'utilisateur pour le périmètre concerné.

## Règles non négociables
- Un seul agent écrit à la fois sur une tâche et sa branche. Aucun relais automatique : l'utilisateur choisit le prochain agent.
- Aucune fusion sans approbation explicite de l'utilisateur : son clic, ou, pour une tâche précise, son accord `CORRIGER+FUSIONNER` (niveau B de `AI_CONTROL/02_RULES/AUTONOMY_LEVELS.md`, avec ses conditions). Une PR par tâche, depuis une branche dédiée.
- Aucun reset ni suppression de données, aucune réinitialisation de Neon, aucun force-push, aucune modification de production sans autorisation.
- Migrations additives ; vérifier le prochain numéro libre avant d'en créer une. Toute migration relève du niveau C (clic de l'utilisateur).
- Rapporter honnêtement les tests : réussi, échoué, non exécuté. Ne jamais déclarer une fonctionnalité terminée sans preuve technique.
- Après chaque étape terminée : mettre à jour `LIVE.md`, commit, push. À la pause ou à la fin : mettre à jour aussi `CURRENT_TASK.md` et, si l'état durable change, `ETAT_REPRISE_AGENT.md`, avec la prochaine action exacte.

Style de travail et économie de tokens : `DIRECTIVE_GENERALE_AGENT_IA_ECONOME_EN_TOKENS.md`. Démarrage d'un nouvel agent : `PROMPTS/PROMPT_DEMARRAGE_AGENT.md`.
