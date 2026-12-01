# Point d'entrée — agents IA Ika Sô

**But : reprendre vite sans relire ni recopier les mêmes règles.** Les fichiers ci-dessous ont chacun une fonction unique. Le code et les changements Git réels priment sur les notes.

## Lecture minimale à chaque session
1. `AGENTS.md` : règles essentielles du dépôt.
2. `AI_CONTROL/04_HANDOVER/LIVE.md` : état de l'étape en cours et prochaine action exacte.
3. `AI_CONTROL/03_TASKS/CURRENT_TASK.md` : verrou, agent, branche, autorisation et périmètre.
4. Vérifier la branche, les commits récents, les PR ouvertes (brouillons compris) et les changements déjà poussés. Ne pas écraser le travail d'un autre agent.

**Ne pas relire systématiquement** l'ordre permanent, la fiche de reprise complète, le cahier des charges, l'architecture ou l'historique. Consulter uniquement les références utiles au lot.

## Quand lire les autres documents
- `AI_CONTROL/02_RULES/ORDRE_PERMANENT_EXECUTION_ACCELEREE.md` : une fois à la première intervention de l'agent sur le projet ; ensuite seulement si sa version change. Il reste applicable sans être renvoyé dans chaque prompt.
- `ETAT_REPRISE_AGENT.md` : nouvelle tâche, reprise nécessitant des décisions durables, contradiction dans les fichiers courts, ou renvoi explicite depuis LIVE/CURRENT_TASK.
- `AI_CONTROL/02_RULES/WORKING_RULES.md` : si une règle de collaboration ou de branche est en jeu.
- `DATA_SAFETY.md` : avant toute migration, opération de données ou retour arrière.
- `AUTONOMY_LEVELS.md` et `APPROVALS.md` : avant toute action dont le niveau d'autorisation compte, notamment fusion ou opération sensible.
- `CAHIER_DES_CHARGES.md`, ordonnance métier et `ARCHITECTURE_TECHNIQUE.md` : uniquement les sections utiles à la tâche.
- `SUIVI_EXECUTION.md`, `TASK_BACKLOG.md`, `Important/SUIVI.md` et classeur : consulter seulement si le lot, les preuves ou le prochain choix l'exigent.
- `PROJECT_CONTEXT.md` : première intervention seulement, puis si le contexte projet a changé.

## Source de vérité — ne pas dupliquer
| Document | Contenu exclusif |
|---|---|
| `LIVE.md` | Carte temporaire : étape, cases faites, prochaine action ; courte, remplacée à chaque étape |
| `CURRENT_TASK.md` | Verrou : agent, branche, statut, autorisation, périmètre |
| `ETAT_REPRISE_AGENT.md` | État durable : décisions, risques et points ouverts qui survivent à une tâche |
| `TASK_BACKLOG.md` | Tâches futures et priorités non encore autorisées |
| `SUIVI_EXECUTION.md` | Historique des réalisations et preuves de tests |
| `CAHIER_DES_CHARGES.md` | Exigences métier validées |
| `ARCHITECTURE_TECHNIQUE.md` | Architecture et conventions techniques |
| `ORDRE_PERMANENT_EXECUTION_ACCELEREE.md` | Méthode d'exécution, priorités, qualité et rapport de livraison |
| `WORKING_RULES.md`, `DATA_SAFETY.md`, `AUTONOMY_LEVELS.md` | Collaboration, protection des données, autorisations |

Une information doit être écrite dans son fichier de référence, puis référencée ailleurs en une ligne au maximum. Ne pas recopier un historique ou une règle dans LIVE, CURRENT_TASK et ETAT_REPRISE.

## Prise et fin de tâche
- Une demande explicite autorise uniquement son périmètre ; consigner l'accord et le niveau dans CURRENT_TASK/APPROVALS.
- Un seul agent écrivain sur une tâche/branche ; l'utilisateur choisit le prochain agent.
- Ouvrir/reprendre une branche dédiée et une PR ; vérifier le diff avant chaque écriture.
- Après chaque étape : mettre à jour LIVE, commit et push.
- À la pause/fin : déclarer le statut réel et mettre à jour CURRENT_TASK. Mettre à jour ETAT_REPRISE seulement si l'état durable change. Ajouter SUIVI_EXECUTION uniquement lorsqu'une réalisation ou une preuve change.
- Ne jamais refaire une étape cochée sans raison ; ne jamais affirmer qu'un test a été exécuté sans preuve.

## Priorité en cas de conflit
1. Sécurité et intégrité des données.
2. Décisions validées par le propriétaire et autorisations de la tâche.
3. Règles AI_CONTROL (verrou, relais, autonomie, données).
4. Ordre permanent d'exécution.
5. Directive générale de style et d'économie de tokens.
6. Le code réel et les preuves vérifiables priment sur les notes anciennes.
