# Instructions pour les agents IA — Ika Sô

Dépôt travaillé successivement par des agents généralistes. GitHub est la mémoire commune.

## Démarrage obligatoire
1. Lire `AI_CONTROL/00_START_HERE.md` : protocole court et rôle des fichiers.
2. Lire `AI_CONTROL/04_HANDOVER/LIVE.md` et `AI_CONTROL/03_TASKS/CURRENT_TASK.md`.
3. Vérifier les branches, PR ouvertes et derniers commits pour confirmer qu'aucun agent n'écrit déjà sur la tâche.
4. Lire `ETAT_REPRISE_AGENT.md` uniquement pour une nouvelle tâche, une reprise avec décisions durables ou si LIVE/CURRENT_TASK renvoient vers lui.
5. Lire l'ordre permanent `AI_CONTROL/02_RULES/ORDRE_PERMANENT_EXECUTION_ACCELEREE.md` une fois par agent/projet, puis seulement si sa version change ou si la tâche exige de revoir ses priorités. Il reste applicable sans être relu à chaque session.

## Règles non négociables
- Un seul agent écrivain par tâche/branche ; l'utilisateur choisit manuellement le suivant.
- Autorisation explicite pour le périmètre ; respecter le niveau A/B/C de `AI_CONTROL/02_RULES/AUTONOMY_LEVELS.md`.
- Aucune fusion sans approbation requise ; aucune opération destructive, aucun force-push, aucune modification de production sans autorisation.
- Migrations additives ; vérifier leur numérotation et leur retour arrière dans `DATA_SAFETY.md`.
- Préserver les changements existants ; examiner diff et commits avant d'écrire.
- Tests rapportés honnêtement ; ne jamais déclarer terminé sans preuve.
- Après chaque étape : mettre à jour LIVE, commit et push. À la pause/fin : mettre à jour CURRENT_TASK et, seulement si l'état durable change, ETAT_REPRISE_AGENT.

Style concis et économie de tokens : `DIRECTIVE_GENERALE_AGENT_IA_ECONOME_EN_TOKENS.md`. Démarrage : `PROMPTS/PROMPT_DEMARRAGE_AGENT.md`.
