# Tâche en cours

Aucune tâche active une fois la PR de TASK-007 fusionnée. Tant que cette PR est ouverte, elle sert de verrou : TASK-007 est `EN ATTENTE D'APPROBATION`, agent Claude (claude.ai, projet « Ika So »), branche `docs/task-007-corrections-suivi`, niveau C (l'utilisateur fusionne).

## Dernières tâches terminées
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
