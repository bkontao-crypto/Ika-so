# Backlog et tableau de bord

État initial établi le 2026-11-29, mis à jour le même jour par TASK-005. Rien n'est inventé : chaque ligne cite sa source. Une tâche du backlog n'est pas autorisée tant que la colonne Autorisation ne le dit pas.

## Tâches
| ID | Tâche | Statut | Autorisation | Branche / PR | Source et notes |
|---|---|---|---|---|---|
| TASK-000 | Activation du système AI_CONTROL | `VÉRIFIÉE` | Accordée le 2026-11-29 (expirée à la fusion) | PR n°45, fusionnée le 2026-11-29 à 18h28 UTC | Vérifié par TASK-005 : commit de fusion présent sur la branche principale, fichiers présents, 2 contrôles `test` réussis sur la PR. Non vérifié : déploiement éventuel |
| TASK-001 | Apporteurs d'affaires, Phase 4 étape 4 (écrans Owner Center et site) | `FUSIONNÉE` (PR n°44, fusion du 2026-11-29 à 15h47 UTC) | Accordée par le propriétaire (demande de la PR, selon la fiche de reprise) | PR n°44 | Historique Git. Vérification après fusion et déploiement : non vérifiée |
| TASK-002 | Phase 5 : journal financier, portefeuilles, retraits, paiement des commissions | `À PROPOSER` | En attente : décisions du propriétaire requises | À définir | `ETAT_REPRISE_AGENT.md`, section « Dernière intervention » |
| TASK-003 | Ajouter `permissions: contents: read` au workflow CI | `À PROPOSER` | En attente (autorisation distincte : workflow) | À définir | Audit TASK-000, recommandation facultative |
| TASK-004 | Ajouter un renvoi vers `AI_CONTROL/00_START_HERE.md` en tête de `ETAT_REPRISE_AGENT.md` et dans `README.md` | `EN COURS` pour la fiche de reprise (fait dans TASK-005) ; `À PROPOSER` pour `README.md` | Fiche de reprise : couverte par TASK-005 ; `README.md` : en attente | PR de TASK-005 | Audit TASK-000 |
| TASK-005 | Clôture de TASK-000 et alignement des fiches de suivi (documentation) | `EN ATTENTE D'APPROBATION` | Accordée le 2026-11-29 (plan complet) | Branche `docs/task-005-cloture-task-000`, PR n°46 | Voir `CURRENT_TASK.md` |
| TASK-006 | Cadrer l'autonomie des agents (fusion et suppression de la branche après accord) et un espace de relais économe en tokens | `À PROPOSER` | En attente : le propriétaire doit choisir parmi les options présentées | À définir | Souhait exprimé le 2026-11-29, voir `DECISION_LOG.md` |

Statuts autorisés : `À FAIRE`, `À PROPOSER`, `EN ATTENTE D'AUTORISATION`, `EN COURS`, `EN PAUSE`, `EN RELAIS`, `EN REVUE`, `EN ATTENTE D'APPROBATION`, `FUSIONNÉE`, `VÉRIFIÉE`, `BLOQUÉE`, `ABANDONNÉE` (définitions dans `00_START_HERE.md`).

## Agents
| Agent | État | Tâche | Dernière activité connue |
|---|---|---|---|
| Claude (claude.ai, projet « Ika So ») | Actif | TASK-005 | 2026-11-29 |
| Claude Code (session du 2026-11-29) | Aucune activité depuis la fusion de la PR n°44 (15h47 UTC) ; pause non déclarée, à confirmer par l'utilisateur | TASK-001 | Dernier commit à 15h41 UTC |
| Autres comptes (ChatGPT/Codex, etc.) | Aucun déclaré | Aucune | Aucune |

Un agent ajoute ou met à jour sa ligne à la prise de tâche et à la pause. L'utilisateur peut corriger ce tableau à tout moment.

## Décisions et actions en attente du propriétaire
Source : `ETAT_REPRISE_AGENT.md` du 2026-11-29. La fiche indiquait que la PR des écrans restait à ouvrir ; elle a été corrigée par TASK-005 (PR n°44 fusionnée).
- Où placer le lien vers la page `#/apporteur` (aucune entrée de menu ajoutée).
- Inscription via Google : le lien `/?ref=CODE` n'est pas capturé automatiquement.
- Texte du règlement des apporteurs, pièces justificatives, barème appliqué.
- Points ouverts de la Phase 3B et constats non modifiés : section 4 de la fiche de reprise.
- Anciennes branches à supprimer par le propriétaire : liste en section 4 de la fiche de reprise.
- Réglages GitHub (protections de branche, jeton limité pour les agents) : voir `06_GITHUB/GITHUB_WORKFLOW.md`.
- Sort du fichier de suivi propre aux annonces expirées : voir la note dans `ETAT_REPRISE_AGENT.md`.
- Choix d'autonomie des agents : TASK-006.
