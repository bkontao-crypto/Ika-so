# Backlog et tableau de bord

État initial établi le 2026-11-29, mis à jour le même jour par TASK-005, TASK-006 et TASK-007. Rien n'est inventé : chaque ligne cite sa source. Une tâche du backlog n'est pas autorisée tant que la colonne Autorisation ne le dit pas.

## Tâches
| ID | Tâche | Statut | Autorisation | Branche / PR | Source et notes |
|---|---|---|---|---|---|
| TASK-000 | Activation du système AI_CONTROL | `VÉRIFIÉE` | Accordée le 2026-11-29 (expirée à la fusion) | PR n°45, fusionnée le 2026-11-29 à 18h28 UTC | Vérifié par TASK-005 : commit de fusion présent sur la branche principale, fichiers présents, 2 contrôles `test` réussis sur la PR. Non vérifié : déploiement éventuel |
| TASK-001 | Apporteurs d'affaires, Phase 4 étape 4 (écrans Owner Center et site) | `FUSIONNÉE` (PR n°44, fusion du 2026-11-29 à 15h47 UTC) | Accordée par le propriétaire (demande de la PR, selon la fiche de reprise) | PR n°44 | Historique Git. Vérification après fusion et déploiement : non vérifiée |
| TASK-002 | Phase 5 : journal financier, portefeuilles, retraits, paiement des commissions | `À PROPOSER` | En attente : décisions du propriétaire requises | À définir | `ETAT_REPRISE_AGENT.md`, sections 3 et 4 |
| TASK-003 | Ajouter `permissions: contents: read` au workflow CI | `À PROPOSER` | En attente (autorisation distincte : workflow, niveau C) | À définir | Audit TASK-000, recommandation facultative |
| TASK-004 | Renvoi vers `AI_CONTROL/00_START_HERE.md` dans `ETAT_REPRISE_AGENT.md` et dans `README.md` | Fiche de reprise : fait dans TASK-005 ; `README.md` : `À PROPOSER` | Fiche de reprise : couverte par TASK-005 ; `README.md` : en attente | PR n°46 | Audit TASK-000 |
| TASK-005 | Clôture de TASK-000 et alignement des fiches de suivi (documentation) | `FUSIONNÉE` | Accordée le 2026-11-29 (expirée à la fusion) | PR n°46, fusionnée le 2026-11-29 à 18h45 UTC | Voir `APPROVALS.md` |
| TASK-006 | Carte de relais `LIVE.md`, fiche de reprise allégée, niveaux d'accord A/B/C (documentation) | `FUSIONNÉE` | Accordée le 2026-11-29 (expirée à la fusion) | PR n°47, fusionnée le 2026-11-29 à 18h52 UTC | 2 contrôles `test` réussis sur la PR |
| TASK-007 | Corrections des fiches de suivi (jeton, Render, état courant) | `EN ATTENTE D'APPROBATION` | « CORRIGER TASK-007 » le 2026-11-29, niveau C | Branche `docs/task-007-corrections-suivi` | Voir `APPROVALS.md` |

Statuts autorisés : `À FAIRE`, `À PROPOSER`, `EN ATTENTE D'AUTORISATION`, `EN COURS`, `EN PAUSE`, `EN RELAIS`, `EN REVUE`, `EN ATTENTE D'APPROBATION`, `FUSIONNÉE`, `VÉRIFIÉE`, `BLOQUÉE`, `ABANDONNÉE` (définitions dans `00_START_HERE.md`).

## Agents
| Agent | État | Tâche | Dernière activité connue |
|---|---|---|---|
| Claude (claude.ai, projet « Ika So ») | En attente de la fusion par l'utilisateur | TASK-007 | 2026-11-29 |
| Claude Code (session du 2026-11-29) | Aucune activité depuis la fusion de la PR n°44 (15h47 UTC) ; pause non déclarée, à confirmer par l'utilisateur | TASK-001 | Dernier commit à 15h41 UTC |
| Autres comptes (ChatGPT/Codex, etc.) | Aucun déclaré | Aucune | Aucune |

Un agent ajoute ou met à jour sa ligne à la prise de tâche et à la pause. L'utilisateur peut corriger ce tableau à tout moment.

## Décisions et actions en attente du propriétaire
Source : `ETAT_REPRISE_AGENT.md`, section 3 (points ouverts de la Phase 4, de la Phase 3B, constats et anciennes branches).
- Sort du fichier de suivi propre aux annonces expirées : voir la section 3 de la fiche de reprise.
- Réglages GitHub : confirmer les règles de la branche principale et la suppression automatique des branches (voir `06_GITHUB/GITHUB_WORKFLOW.md`).
- Confirmer que « Auto-Deploy » est sur Off dans Render.
- Adresse e-mail Git signalée invalide par l'audit de TASK-000 (réglage local du propriétaire).
