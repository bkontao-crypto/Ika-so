# Tâche en cours

- ID et titre : TASK-009, resynchronisation des fiches de suivi après les PR n°48 à 50 (documentation seule)
- Statut : `EN COURS`
- Agent actif : Claude (claude.ai, projet « Ika So »)
- Branche : `docs/task-009-resync-fiches`
- Autorisation : « CORRIGER TASK-009 » (2026-11-29). Voir `AI_CONTROL/09_DECISIONS/APPROVALS.md`.
- Niveau d'accord : A (documentation seule ; l'utilisateur fusionne). Aucun code, aucune migration.
- Périmètre : liste des retours arrière de `ETAT_REPRISE_AGENT.md` §6 (retour de 103 et 102), `LIVE.md`, `CURRENT_TASK.md`, `TASK_BACKLOG.md`, `APPROVALS.md`.
- Prochaine action exacte : corriger les fiches, ouvrir la PR.

## Dernières tâches terminées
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

## Actions du propriétaire que les agents ne peuvent pas faire
- Réglages GitHub : confirmer les règles de la branche principale et la suppression automatique des branches fusionnées.
- Confirmer que « Auto-Deploy » est sur Off dans Render.
- Adresse e-mail Git à corriger (signalée par l'audit de TASK-000).
- Sauvegarde ou branche Neon avant le déploiement de la migration 106.
