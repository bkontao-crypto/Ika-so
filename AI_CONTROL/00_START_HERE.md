# Point d'entrée obligatoire (tout agent IA)

Révision du 2026-12-01 (ordre permanent d'exécution accélérée ajouté), après celle du 2026-11-29 (TASK-000, puis TASK-006). Cette page dit quoi lire, qui fait foi et comment plusieurs agents se succèdent sans se marcher dessus.

## Modèle de collaboration
Chaque compte IA est un agent généraliste, de même niveau et sans spécialisation attribuée. Un agent peut analyser, concevoir, coder, tester, auditer, documenter ou intégrer selon la tâche restante.

## Ordre de lecture (minimum utile)
1. Cette page.
2. `AI_CONTROL/04_HANDOVER/LIVE.md` : la carte de relais (tâche interrompue, étapes faites, prochaine action exacte).
3. `AI_CONTROL/03_TASKS/CURRENT_TASK.md` : le verrou (agent actif, branche, statut, autorisation, périmètre).
4. `ETAT_REPRISE_AGENT.md` (racine) : l'état durable du projet, au format imposé par `DIRECTIVE_GENERALE_AGENT_IA_ECONOME_EN_TOKENS.md`.
5. **`AI_CONTROL/02_RULES/ORDRE_PERMANENT_EXECUTION_ACCELEREE.md` : ordre permanent du propriétaire (méthode de travail, priorités des lots, exigences de qualité, livraison de session). À appliquer à chaque session.**
6. `AI_CONTROL/02_RULES/WORKING_RULES.md`, `AI_CONTROL/02_RULES/DATA_SAFETY.md` et `AI_CONTROL/02_RULES/AUTONOMY_LEVELS.md`.
7. Les fichiers que ces documents désignent. Ne pas relire toute la conversation ni tout le dépôt.

À la première intervention seulement : `AI_CONTROL/01_PROJECT/PROJECT_CONTEXT.md`.

## Qui fait foi
| Besoin | Fichier |
|---|---|
| Où en est la tâche interrompue, prochaine action exacte | `AI_CONTROL/04_HANDOVER/LIVE.md` |
| Qui travaille, sur quelle branche, avec quelle autorisation | `AI_CONTROL/03_TASKS/CURRENT_TASK.md` |
| État durable, décisions à prendre, prochaine tâche | `ETAT_REPRISE_AGENT.md` (`CURRENT_HANDOVER.md` n'est qu'un pointeur) |
| Méthode d'exécution, ordre des lots, qualité exigée, rapport de fin de session | `AI_CONTROL/02_RULES/ORDRE_PERMANENT_EXECUTION_ACCELEREE.md` |
| Backlog et tableau de bord | `AI_CONTROL/03_TASKS/TASK_BACKLOG.md` |
| Niveau d'accord (A, B, C) : ce que l'agent peut faire seul | `AI_CONTROL/02_RULES/AUTONOMY_LEVELS.md` |
| Historique des tâches et preuves de tests | `SUIVI_EXECUTION.md` |
| Journal détaillé, anomalies BUG-xxx, décisions DEC-xxx | `Important/SUIVI.md` et le classeur de suivi (voir `Dossier_Suivi/00_INDEX.md`) |
| Décisions et autorisations | `AI_CONTROL/09_DECISIONS/` |
| Exigences métier, architecture | `CAHIER_DES_CHARGES.md`, `ARCHITECTURE_TECHNIQUE.md` |
| Style de travail, économie de tokens, commandes courtes | `DIRECTIVE_GENERALE_AGENT_IA_ECONOME_EN_TOKENS.md` |

## Priorité entre documents
1. Sécurité et intégrité des données.
2. Décisions déjà validées par l'utilisateur.
3. `AI_CONTROL` : processus (autorisation, verrou, relais, GitHub) et ordre permanent d'exécution accélérée.
4. La directive générale : style, concision, commandes courtes.
5. Le code réel prime sur toute note de suivi : vérifier avant de s'y fier.

Une demande explicite de l'utilisateur dans la conversation (par exemple `CONTINUER` ou `CORRIGER` suivi d'un sujet) vaut autorisation pour le périmètre qu'elle désigne ; l'agent la consigne dans `CURRENT_TASK.md` et `APPROVALS.md`, avec le niveau d'accord (A par défaut). Une tâche présente dans le backlog n'est pas autorisée pour autant.

## Statuts d'une tâche
`À PROPOSER` → `EN ATTENTE D'AUTORISATION` → `À FAIRE` → `EN COURS` ⇄ `EN PAUSE` → `EN RELAIS` → `EN COURS` → `EN REVUE` → `EN ATTENTE D'APPROBATION` → `FUSIONNÉE` → `VÉRIFIÉE`. `BLOQUÉE` et `ABANDONNÉE` sont possibles à tout moment.

- `EN RELAIS` : pause déclarée et nouvel agent désigné par l'utilisateur.
- `EN ATTENTE D'APPROBATION` : PR ouverte, en attente de l'utilisateur (niveaux A et C), ou en attente du contrôle `test` (niveau B).
- `FUSIONNÉE` : fusion approuvée et effectuée. `VÉRIFIÉE` : résultat contrôlé après fusion.

Correspondance avec les statuts de `SUIVI_EXECUTION.md` :
| Statut de tâche | Statut dans le suivi |
|---|---|
| `À PROPOSER`, `EN ATTENTE D'AUTORISATION`, `À FAIRE` | À FAIRE |
| `EN COURS`, `EN PAUSE`, `EN RELAIS` | EN COURS |
| `EN REVUE`, `EN ATTENTE D'APPROBATION` | RÉALISÉ, NON VÉRIFIÉ, ou TERMINÉ ET VÉRIFIÉ si des tests réussis sont consignés |
| `FUSIONNÉE` | RÉALISÉ, NON VÉRIFIÉ |
| `VÉRIFIÉE` | TERMINÉ ET VÉRIFIÉ |
| `BLOQUÉE` | BLOQUÉ |
| `ABANDONNÉE` | pas d'équivalent : noter le motif |

## Prise de tâche (verrou)
1. Lire `LIVE.md`, `CURRENT_TASK.md` et la fiche de reprise.
2. Chercher un autre agent actif : branches de tâche, PR ouvertes (brouillons compris) et commits des dernières 24 h. En cas d'activité récente sans pause déclarée, s'arrêter et demander à l'utilisateur.
3. Vérifier l'autorisation et son niveau (`APPROVALS.md` ou demande explicite dans la conversation). Ne pas supposer.
4. Créer ou reprendre la branche de tâche. Le premier commit renseigne `CURRENT_TASK.md` (agent actif, statut `EN COURS`, branche, autorisation, niveau, périmètre) et `LIVE.md`. Ouvrir tôt une PR en brouillon : c'est le signal visible pour les autres agents.
5. Un seul agent écrit sur la branche.

Sur la branche principale, `CURRENT_TASK.md` ne change que par fusion de PR. Pendant le travail, la version de la branche de tâche et la PR en brouillon font foi. En cas de doute, l'utilisateur arbitre.

## Après chaque étape, et avant une pause ou une fin de session
Après chaque étape terminée : écraser `LIVE.md`, commit, push. Un agent peut atteindre sa limite à tout moment, y compris à la dernière ligne d'une tâche.

Avant une pause ou une fin de session, déclarer `EN PAUSE` ou `SESSION TERMINÉE`, puis mettre à jour :
- `LIVE.md` et `CURRENT_TASK.md` (statut, prochaine action exacte) ;
- `ETAT_REPRISE_AGENT.md` seulement si l'état durable change (décision, point ouvert, prochaine tâche) ;
- `SUIVI_EXECUTION.md` si une entrée avance.

Indiquer : terminé et vérifié, reste à faire, fichiers touchés, branche, dernier commit, état du push, tests exécutés et résultats (réussi, échoué, non exécuté), risques, décisions en attente. Commit intermédiaire et push si possible et autorisé. Sinon, expliquer pourquoi et préserver les modifications locales. Le rapport de fin de session suit la liste du §7 de l'ordre permanent (fonctionnalités terminées et partielles, fichiers, migrations, tests, problèmes, prochaine tâche, avancement).

## Reprise
L'utilisateur choisit l'agent entrant. Celui-ci applique la checklist de `AI_CONTROL/04_HANDOVER/CURRENT_HANDOVER.md`, part de `LIVE.md`, ne refait pas les étapes cochées et ne reprend que le reste, dans le périmètre autorisé.

## Rappels
- Migrations : voir `DATA_SAFETY.md` (numérotation, retour arrière). Toute migration relève du niveau C.
- Fusion : jamais sans approbation explicite de l'utilisateur, c'est-à-dire son clic, ou son accord `CORRIGER+FUSIONNER` pour la tâche (voir `AUTONOMY_LEVELS.md`).
- Ne jamais déclarer une fonctionnalité terminée sans preuve technique : présence du code, fonctionnalité opérationnelle et fonctionnalité testée sont trois choses distinctes.
- Démarrer un nouvel agent : `PROMPTS/PROMPT_DEMARRAGE_AGENT.md`.
