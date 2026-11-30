# Backlog et tableau de bord

État initial établi le 2026-11-29, mis à jour les 2026-11-29 et 2026-11-30 par TASK-005, TASK-006, TASK-007, TASK-008, TASK-009, TASK-010 et TASK-011. Rien n'est inventé : chaque ligne cite sa source. Une tâche du backlog n'est pas autorisée tant que la colonne Autorisation ne le dit pas.

## Tâches
| ID | Tâche | Statut | Autorisation | Branche / PR | Source et notes |
|---|---|---|---|---|---|
| TASK-000 | Activation du système AI_CONTROL | `VÉRIFIÉE` | Accordée le 2026-11-29 (expirée à la fusion) | PR n°45, fusionnée le 2026-11-29 à 18h28 UTC | Vérifié par TASK-005 : commit de fusion présent sur la branche principale, fichiers présents, 2 contrôles `test` réussis sur la PR. Non vérifié : déploiement éventuel |
| TASK-001 | Apporteurs d'affaires, Phase 4 étape 4 (écrans Owner Center et site) | `FUSIONNÉE` (PR n°44, fusion du 2026-11-29 à 15h47 UTC) | Accordée par le propriétaire (demande de la PR, selon la fiche de reprise) | PR n°44 | Historique Git. Vérification après fusion et déploiement : non vérifiée |
| TASK-002 | Phase 5 : journal financier, portefeuilles, retraits, paiement des commissions (découpée en lots) | Lot 1 : `FUSIONNÉE`. Lot 2 : `FUSIONNÉE` (voir TASK-008). Lot 3 : en cours de découpage (voir TASK-011). Lots 4 à 6 : `À PROPOSER` | Lot 1 : « CORRIGER TASK-002 lot 1 » puis « oui » le 2026-11-29, niveau C (expirée à la fusion). Lot 2 : voir TASK-008. Lots suivants : en attente | Lot 1 : PR n°49, fusionnée le 2026-11-29 à 20h04 UTC. Lot 2 : PR n°53 et n°54 | `ETAT_REPRISE_AGENT.md` ; `APPROVALS.md`. Lot 1 : migration 106, 2 contrôles `test` réussis sur la PR. Application de la 106 en production : non vérifiée |
| TASK-003 | Ajouter `permissions: contents: read` au workflow CI | `À PROPOSER` | En attente (autorisation distincte : workflow, niveau C) | À définir | Audit TASK-000, recommandation facultative |
| TASK-004 | Renvoi vers `AI_CONTROL/00_START_HERE.md` dans `ETAT_REPRISE_AGENT.md` et dans `README.md` | Fiche de reprise : fait dans TASK-005 ; `README.md` : `À PROPOSER` | Fiche de reprise : couverte par TASK-005 ; `README.md` : en attente | PR n°46 | Audit TASK-000 |
| TASK-005 | Clôture de TASK-000 et alignement des fiches de suivi (documentation) | `FUSIONNÉE` | Accordée le 2026-11-29 (expirée à la fusion) | PR n°46, fusionnée le 2026-11-29 à 18h45 UTC | Voir `APPROVALS.md` |
| TASK-006 | Carte de relais `LIVE.md`, fiche de reprise allégée, niveaux d'accord A/B/C (documentation) | `FUSIONNÉE` | Accordée le 2026-11-29 (expirée à la fusion) | PR n°47, fusionnée le 2026-11-29 à 18h52 UTC | 2 contrôles `test` réussis sur la PR |
| TASK-007 | Corrections des fiches de suivi (jeton, Render, état courant) | `FUSIONNÉE` | « CORRIGER TASK-007 » le 2026-11-29, niveau C (expirée à la fusion) | PR n°48, fusionnée le 2026-11-29 à 19h36 UTC | Historique Git (commit de fusion `e321c2a`). Contrôle `test` de la PR : non relu par TASK-009 |
| TASK-008 | TASK-002 lot 2 : lecture du journal financier et écran Owner Center (sans migration) | `VÉRIFIÉE` (avec le correctif de TASK-010) | « CORRIGER TASK-008 » puis « CONTINUER TASK-008 » le 2026-11-29, niveau A (expire à la fusion de la PR de clôture) | PR n°52 (verrou), n°53 (serveur), n°54 (écran), fusionnées le 2026-11-29 à 20h35, 20h49 et 20h58 UTC ; clôture documentaire : PR n°55 | Fiche `AI_CONTROL/03_TASKS/TASK-008_JOURNAL_LECTURE.md` ; `docs/JOURNAL_FINANCIER.md`. Contrôle `test` de la PR n°54 réussi, déclaré par le propriétaire (non relu par l'agent). Vérification : recette navigateur du 2026-11-29 (Claude Code, base jetable PostgreSQL 16, paiements d'essai) : clair, sombre, ordinateur, mobile iPhone 13, état vide, pagination 50 puis 65 sans doublon, filtre devise, réinitialisation, 0 erreur console ; débordement en largeur trouvé et corrigé par TASK-010 ; `npm test` 730/730 en local. Production non vérifiée |
| TASK-009 | Resynchronisation des fiches de suivi après les PR n°48 à 50 (retours arrière 103 et 102, `LIVE.md`, `CURRENT_TASK.md`, backlog) | `FUSIONNÉE` | « CORRIGER TASK-009 » le 2026-11-29, niveau A (expirée à la fusion) | PR n°51, fusionnée le 2026-11-29 à 20h31 UTC | Voir `APPROVALS.md` |
| TASK-010 | Correctif : l'écran Journal financier débordait en largeur (bloc du tableau sans `min-width: 0` dans la grille) | `FUSIONNÉE` | Formulaire du 2026-11-29 (« Corriger maintenant »), niveau A (expirée à la fusion) | Branche `fix/task-010-journal-debordement` | `public/js/owner/v-journal.js`, `test/journal-ecran.test.js` ; `npm test` 731/731 en local (PostgreSQL 16) ; navigateur : débordement 0 en clair, sombre, ordinateur et mobile |
| TASK-011 | TASK-002 lot 3 : moteur de répartition (§21) | Étape 1 (règles pures) : `FUSIONNÉE` (PR n°59). Correctifs de l'étape 1 : `FUSIONNÉE` (PR n°60). Étapes 2 à 4 : `À PROPOSER` | Décisions des 6 questions : 2026-11-29. Étape 1 : « CONTINUER TASK-011 étape 1 », niveau A (expirée à la fusion). Correctifs : choix du propriétaire du 2026-11-30, niveau A (expirée à la fusion). Étape 2 (migration 107) : en attente, niveau C | Étape 1 : PR n°59, fusionnée le 2026-11-30 (commit `ae69d81`) à la demande explicite du propriétaire. Correctifs : PR n°60, fusionnée par le propriétaire le 2026-11-30 à 00h31 UTC (commit `7bebd12`) | Fiche `AI_CONTROL/03_TASKS/TASK-011_REPARTITION.md` ; `server/lib/split-rules.js`, `test/split-rules.test.js`. Étape 1 : `npm test` 739/739 en local (PostgreSQL 16, Claude Code). Correctifs (3 tests ajoutés) : 2 contrôles `test` réussis sur le commit `19cb8f6`, relus par l'agent (claude.ai, sans exécution locale). Restent pour l'étape 3 : cumul des remboursements, normalisation des doublons de bénéficiaires |

Statuts autorisés : `À FAIRE`, `À PROPOSER`, `EN ATTENTE D'AUTORISATION`, `EN COURS`, `EN PAUSE`, `EN RELAIS`, `EN REVUE`, `EN ATTENTE D'APPROBATION`, `FUSIONNÉE`, `VÉRIFIÉE`, `BLOQUÉE`, `ABANDONNÉE` (définitions dans `00_START_HERE.md`).

## Agents
| Agent | État | Tâche | Dernière activité connue |
|---|---|---|---|
| Claude (claude.ai, projet « Ika So ») | Fin de tâche : correctifs de l'étape 1 fusionnés (PR n°60) ; a fusionné la PR n°59 sur demande explicite du propriétaire ; clôture du backlog en cours (branche `docs/task-011-backlog-cloture`) | TASK-011 (correctifs de l'étape 1) | 2026-11-30 |
| Claude Code (session du 2026-11-29) | Premier commit de la PR n°49 à 19h47 UTC, puis reprise de la PR par Claude (claude.ai) ; PR fusionnée à 20h04 UTC ; pause non déclarée, à confirmer par l'utilisateur | TASK-001, TASK-002 lot 1 | 19h47 UTC |
| Claude Code (session du 2026-11-29 soir) | Fin de tâche : étape 1 de TASK-011 écrite et fusionnée (PR n°59) | TASK-010, TASK-011 | 2026-11-29 |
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
- Journal financier : recette navigateur de l'écran (clair, sombre, mobile) ; entrée de menu visible ou non aux admins délégués ; choix du lot suivant de la Phase 5.
- TASK-011 : autorisation de niveau C pour l'étape 2 (migration 107 ; sauvegarde ou branche Neon avant déploiement ; l'agent claude.ai ne peut pas exécuter PostgreSQL, donc une session Claude Code est préférable pour les tests de la migration).
