# Tâche en cours

Aucune tâche active après la fusion de la PR de l'étape 3 de TASK-011. Tant que cette PR est ouverte, la PR et la branche `feature/task-011-service-repartition` servent de verrou (niveau C par prudence, agent Claude de claude.ai).

Aucune autre tâche n'est autorisée. L'étape 4 de TASK-011 (écran Owner Center) reste `À PROPOSER` : elle demande une autorisation distincte.

## Dernières tâches terminées
- TASK-011 étape 3 : service de répartition, migration 108, origine `SPLIT` du journal (cette PR, `EN ATTENTE D'APPROBATION` ; aucun test exécuté par l'agent, contrôle `test` de la PR à lire).
- TASK-011 étape 2 : migration 107, tables des règles et des répartitions (PR n°62, fusionnée le 2026-11-30, commit `e4fba2d`).
- TASK-011 étape 1 : règles pures (PR n°59 et n°60, fusionnées).
- TASK-010 : débordement de l'écran du journal ; TASK-008 : lecture du journal et écran (PR n°53 et n°54).

## Pour démarrer une tâche
1. Lire `AI_CONTROL/00_START_HERE.md`, `AI_CONTROL/04_HANDOVER/LIVE.md` et `ETAT_REPRISE_AGENT.md`.
2. Vérifier l'autorisation de l'utilisateur, son niveau (A, B ou C) et l'absence d'agent actif (branches, PR ouvertes, commits des dernières 24 h).
3. Remplacer ce fichier et `LIVE.md`, dans le premier commit de la branche de tâche : ID, titre, statut `EN COURS`, agent, branche, autorisation, niveau, périmètre, prochaine action exacte.
4. Avant la PR finale, remettre ce fichier et `LIVE.md` à un état qui reste vrai après la fusion, car la version fusionnée devient celle de la branche principale.

## Actions du propriétaire que les agents ne peuvent pas faire
- Réglages GitHub : confirmer les règles de la branche principale et la suppression automatique des branches fusionnées.
- Confirmer que « Auto-Deploy » est sur Off dans Render.
- Adresse e-mail Git à corriger (signalée par l'audit de TASK-000).
- Sauvegarde ou branche Neon avant le déploiement des migrations 106, 107 et 108 (la 107 est déjà sur `main` : un déploiement l'appliquerait).
