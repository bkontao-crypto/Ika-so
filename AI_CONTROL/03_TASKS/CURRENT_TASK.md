# Tâche en cours

Aucune tâche active. Ce fichier décrit l'état de la branche principale après la fusion des PR de TASK-005 (n°46) puis de TASK-006. Tant que ces PR sont ouvertes, elles servent de verrou : TASK-006 est `EN ATTENTE D'APPROBATION`, agent Claude (claude.ai, projet « Ika So »), branche `docs/task-006-relais-autonomie`, à fusionner après la PR n°46.

## Dernières tâches terminées
- TASK-006 : carte de relais, fiche de reprise allégée, niveaux d'accord A/B/C (documentation).
- TASK-005 : clôture de TASK-000 et alignement des fiches de suivi (documentation).
- TASK-000 est `VÉRIFIÉE` (PR n°45 fusionnée le 2026-11-29 à 18h28 UTC).

## Pour démarrer une tâche
1. Lire `AI_CONTROL/00_START_HERE.md`, `AI_CONTROL/04_HANDOVER/LIVE.md` et `ETAT_REPRISE_AGENT.md`.
2. Vérifier l'autorisation de l'utilisateur, son niveau (A, B ou C) et l'absence d'agent actif (branches, PR ouvertes, commits des dernières 24 h).
3. Remplacer ce fichier et `LIVE.md`, dans le premier commit de la branche de tâche : ID, titre, statut `EN COURS`, agent, branche, autorisation, niveau, périmètre, prochaine action exacte.

## Actions du propriétaire que les agents ne peuvent pas faire
- Réglages GitHub : protections de branche, suppression automatique des branches fusionnées, jeton limité pour les agents (voir `AI_CONTROL/02_RULES/AUTONOMY_LEVELS.md`).
- Vérifier le déploiement automatique sur Render à la fusion.
- Adresse e-mail Git à corriger (signalée par l'audit de TASK-000).
