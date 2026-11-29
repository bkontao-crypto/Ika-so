# Backlog et tableau de bord

État initial établi le 2026-11-29, mis à jour le même jour par TASK-005, TASK-006, TASK-007 et TASK-008. Rien n'est inventé : chaque ligne cite sa source. Une tâche du backlog n'est pas autorisée tant que la colonne Autorisation ne le dit pas.

## Tâches
| ID | Tâche | Statut | Autorisation | Branche / PR | Source et notes |
|---|---|---|---|---|---|
| TASK-000 | Activation du système AI_CONTROL | `VÉRIFIÉE` | Accordée le 2026-11-29 (expirée à la fusion) | PR n°45, fusionnée le 2026-11-29 à 18h28 UTC | Vérifié par TASK-005 : commit de fusion présent sur la branche principale, fichiers présents, 2 contrôles `test` réussis sur la PR. Non vérifié : déploiement éventuel |
| TASK-001 | Apporteurs d'affaires, Phase 4 étape 4 (écrans Owner Center et site) | `FUSIONNÉE` (PR n°44, fusion du 2026-11-29 à 15h47 UTC) | Accordée par le propriétaire (demande de la PR, selon la fiche de reprise) | PR n°44 | Historique Git. Vérification après fusion et déploiement : non vérifiée |
| TASK-002 | Phase 5 : journal financier, portefeuilles, retraits, paiement des commissions (découpée en lots) | Lot 1 : `FUSIONNÉE`. Lot 2 : voir TASK-008. Lots 3 à 6 : `À PROPOSER` | Lot 1 : « CORRIGER TASK-002 lot 1 » puis « oui » le 2026-11-29, niveau C (expirée à la fusion). Lots suivants : en attente | Lot 1 : PR n°49, fusionnée le 2026-11-29 à 20h04 UTC | `ETAT_REPRISE_AGENT.md` ; `APPROVALS.md`. Lot 1 : migration 106, 2 contrôles `test` réussis sur la PR. Application de la 106 en production : non vérifiée |
| TASK-003 | Ajouter `permissions: contents: read` au workflow CI | `À PROPOSER` | En attente (autorisation distincte : workflow, niveau C) | À définir | Audit TASK-000, recommandation facultative |
| TASK-004 | Renvoi vers `AI_CONTROL/00_START_HERE.md` dans `ETAT_REPRISE_AGENT.md` et dans `README.md` | Fiche de reprise : fait dans TASK-005 ; `README.md` : `À PROPOSER` | Fiche de reprise : couverte par TASK-005 ; `README.md` : en attente | PR n°46 | Audit TASK-000 |
| TASK-005 | Clôture de TASK-000 et alignement des fiches de suivi (documentation) | `FUSIONNÉE` | Accordée le 2026-11-29 (expirée à la fusion) | PR n°46, fusionnée le 2026-11-29 à 18h45 UTC | Voir `APPROVALS.md` |
| TASK-006 | Carte de relais `LIVE.md`, fiche de reprise allégée, niveaux d'accord A/B/C (documentation) | `FUSIONNÉE` | Accordée le 2026-11-29 (expirée à la fusion) | PR n°47, fusionnée le 2026-11-29 à 18h52 UTC | 2 contrôles `test` réussis sur la PR |
| TASK-007 | Corrections des fiches de suivi (jeton, Render, état courant) | `EN ATTENTE D'APPROBATION` (statut non revérifié : plus aucune PR ouverte au 2026-11-29 à 20h04 UTC, fusion probable à confirmer) | « CORRIGER TASK-007 » le 2026-11-29, niveau C | Branche `docs/task-007-corrections-suivi` | Voir `APPROVALS.md` |
| TASK-008 | TASK-002 lot 2 : lecture du journal financier et écran Owner Center (sans migration) | `À PROPOSER` | En attente : autorisation de l'utilisateur (niveau A proposé) | À définir | Fiche `AI_CONTROL/03_TASKS/TASK-008_JOURNAL_LECTURE.md`. Préparation (fiche seule) : PR de documentation de la branche `docs/task-008-fiche-journal-lecture` |

Statuts autorisés : `À FAIRE`, `À PROPOSER`, `EN ATTENTE D'AUTORISATION`, `EN COURS`, `EN PAUSE`, `EN RELAIS`, `EN REVUE`, `EN ATTENTE D'APPROBATION`, `FUSIONNÉE`, `VÉRIFIÉE`, `BLOQUÉE`, `ABANDONNÉE` (définitions dans `00_START_HERE.md`).

## Agents
| Agent | État | Tâche | Dernière activité connue |
|---|---|---|---|
| Claude (claude.ai, projet « Ika So ») | En attente de l'approbation de la PR de documentation | TASK-008 (fiche) et clôture du lot 1 de TASK-002 | 2026-11-29 |
| Claude Code (session du 2026-11-29) | Premier commit de la PR n°49 à 19h47 UTC, puis reprise de la PR par Claude (claude.ai) ; PR fusionnée à 20h04 UTC ; pause non déclarée, à confirmer par l'utilisateur | TASK-001, TASK-002 lot 1 | 19h47 UTC |
| Autres comptes (ChatGPT/Codex, etc.) | Aucun déclaré | Aucune | Aucune |

Un agent ajoute ou met à jour sa ligne à la prise de tâche et à la pause. L'utilisateur peut corriger ce tableau à tout moment.

## Décisions et actions en attente du propriétaire
Source : `ETAT_REPRISE_AGENT.md`, section 3 (points ouverts de la Phase 4, de la Phase 3B, constats et anciennes branches).
- Sort du fichier de suivi propre aux annonces expirées : voir la section 3 de la fiche de reprise.
- Réglages GitHub : confirmer les règles de la branche principale et la suppression automatique des branches (voir `06_GITHUB/GITHUB_WORKFLOW.md`).
- Confirmer que « Auto-Deploy » est sur Off dans Render.
- Adresse e-mail Git signalée invalide par l'audit de TASK-000 (réglage local du propriétaire).
- Avant le déploiement de la migration 106 : sauvegarde ou branche Neon (la migration s'applique au démarrage du serveur).
- Décision à prendre plus tard : `provider_ref` d'un remboursement saisi avant la confirmation du fournisseur reste vide dans le journal ; le corriger demanderait un nouveau type d'écriture (lot ultérieur).
