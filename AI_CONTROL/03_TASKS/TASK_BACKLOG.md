# Backlog et tableau de bord

État initial établi le 2026-11-29. Rien n'est inventé : chaque ligne cite sa source. Une tâche du backlog n'est pas autorisée tant que la colonne Autorisation ne le dit pas.

## Tâches
| ID | Tâche | Statut | Autorisation | Branche / PR | Source et notes |
|---|---|---|---|---|---|
| TASK-000 | Activation du système AI_CONTROL | `EN ATTENTE D'APPROBATION` | Accordée le 2026-11-29 | Branche `docs/task-000-activation-ai-control`, PR en brouillon | Voir `CURRENT_TASK.md` |
| TASK-001 | Apporteurs d'affaires, Phase 4 étape 4 (écrans Owner Center et site) | `FUSIONNÉE` (PR n°44, fusion du 2026-11-29 à 15h47 UTC) | Accordée par le propriétaire (demande de la PR, selon la fiche de reprise) | PR n°44 | Historique Git. Vérification après fusion et déploiement : non vérifiée |
| TASK-002 | Phase 5 : journal financier, portefeuilles, retraits, paiement des commissions | `À PROPOSER` | En attente : décisions du propriétaire requises | À définir | `ETAT_REPRISE_AGENT.md`, section « Dernière intervention » |
| TASK-003 | Ajouter `permissions: contents: read` au workflow CI | `À PROPOSER` | En attente (autorisation distincte : workflow) | À définir | Audit TASK-000, recommandation facultative |
| TASK-004 | Ajouter un renvoi vers `AI_CONTROL/00_START_HERE.md` en tête de `ETAT_REPRISE_AGENT.md` et dans `README.md` | `À PROPOSER` | En attente | À définir | Audit TASK-000. À faire par le prochain agent qui met la fiche à jour |

Statuts autorisés : `À FAIRE`, `À PROPOSER`, `EN ATTENTE D'AUTORISATION`, `EN COURS`, `EN PAUSE`, `EN RELAIS`, `EN REVUE`, `EN ATTENTE D'APPROBATION`, `FUSIONNÉE`, `VÉRIFIÉE`, `BLOQUÉE`, `ABANDONNÉE` (définitions dans `00_START_HERE.md`).

## Agents
| Agent | État | Tâche | Dernière activité connue |
|---|---|---|---|
| Claude (claude.ai, projet « Ika So ») | Actif | TASK-000 | 2026-11-29 |
| Claude Code (session du 2026-11-29) | Pause non déclarée | TASK-001 | Dernier commit à 15h41 UTC |
| Autres comptes (ChatGPT/Codex, etc.) | Aucun déclaré | Aucune | Aucune |

Un agent ajoute ou met à jour sa ligne à la prise de tâche et à la pause. L'utilisateur peut corriger ce tableau à tout moment.

## Décisions et actions en attente du propriétaire
Source : `ETAT_REPRISE_AGENT.md` du 2026-11-29 (16h02 UTC). À confirmer : cette fiche indique que la PR des écrans restait à ouvrir alors que l'historique Git montre sa fusion (PR n°44, 15h47 UTC).
- Où placer le lien vers la page `#/apporteur` (aucune entrée de menu ajoutée).
- Inscription via Google : le lien `/?ref=CODE` n'est pas capturé automatiquement.
- Texte du règlement des apporteurs, pièces justificatives, barème appliqué.
- Points ouverts de la Phase 3B et constats non modifiés : section 4 de la fiche de reprise.
- Anciennes branches à supprimer par le propriétaire : liste en section 4 de la fiche de reprise.
- Réglages GitHub (protections de branche) : voir `06_GITHUB/GITHUB_WORKFLOW.md`.
