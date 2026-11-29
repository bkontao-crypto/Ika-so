# Tâche en cours

Aucune tâche active après la fusion de la PR de TASK-009. Tant que cette PR est ouverte, la PR et la branche `docs/task-009-resync-fiches` servent de verrou (niveau A, documentation seule, agent Claude de claude.ai).

Aucune tâche n'est autorisée pour la suite. TASK-008 reste `À PROPOSER` : elle n'est pas autorisée tant que l'utilisateur ne l'a pas demandé (« CORRIGER TASK-008 » ou « CONTINUER TASK-008 »).

## Dernières tâches terminées
- TASK-009 : resynchronisation des fiches de suivi (cette PR, `EN ATTENTE D'APPROBATION`).
- TASK-008 (préparation) : fiche du lot 2 de TASK-002 (PR n°50, fusionnée le 2026-11-29 à 20h16 UTC).
- TASK-002 lot 1 : journal financier en ajout seul, migration 106 (PR n°49, fusionnée le 2026-11-29 à 20h04 UTC).
- TASK-007 : corrections des fiches de suivi (PR n°48, fusionnée le 2026-11-29 à 19h36 UTC).
- TASK-006 : carte de relais, fiche de reprise allégée, niveaux d'accord A/B/C (PR n°47, fusionnée).
- TASK-005 : clôture de TASK-000 et alignement des fiches de suivi (PR n°46, fusionnée).
- TASK-000 est `VÉRIFIÉE` (PR n°45).

## Pour démarrer une tâche
1. Lire `AI_CONTROL/00_START_HERE.md`, `AI_CONTROL/04_HANDOVER/LIVE.md` et `ETAT_REPRISE_AGENT.md`.
2. Vérifier l'autorisation de l'utilisateur, son niveau (A, B ou C) et l'absence d'agent actif (branches, PR ouvertes, commits des dernières 24 h).
3. Remplacer ce fichier et `LIVE.md`, dans le premier commit de la branche de tâche : ID, titre, statut `EN COURS`, agent, branche, autorisation, niveau, périmètre, prochaine action exacte.
4. Avant la PR finale, remettre ce fichier et `LIVE.md` à un état qui reste vrai après la fusion (aucune tâche active), car la version fusionnée devient celle de la branche principale.

## Actions du propriétaire que les agents ne peuvent pas faire
- Réglages GitHub : confirmer les règles de la branche principale et la suppression automatique des branches fusionnées.
- Confirmer que « Auto-Deploy » est sur Off dans Render.
- Adresse e-mail Git à corriger (signalée par l'audit de TASK-000).
- Sauvegarde ou branche Neon avant le déploiement de la migration 106.
