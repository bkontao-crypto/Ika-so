# Tâche en cours

- ID et titre : aucune (verrou libre). Dernières tâches : fiche TASK-014 des retraits `AI_CONTROL/03_TASKS/TASK-014_RETRAITS.md` fusionnée (PR n°77, 2026-12-01), 9 questions répondues ; resynchronisation des fiches de suivi (branche `docs/task-014-suivi`, documentation seule).
- Statut : `LIBRE`
- Agent actif : aucun
- Branche : aucune
- Autorisation : aucune tâche de code autorisée ; en attendre une du propriétaire (backlog : `AI_CONTROL/03_TASKS/TASK_BACKLOG.md`). Pour TASK-014 : autoriser l'étape 1 (« CONTINUER TASK-014 étape 1 », niveau C probable, migration 109 à revérifier).
- Prochaine action exacte : aucune ; lire `ETAT_REPRISE_AGENT.md` §4 et la fiche TASK-014 (questions 7 et 8 : actions du propriétaire avant l'ouverture des retraits).

## Pour démarrer une tâche
1. Lire `AI_CONTROL/00_START_HERE.md`, `AI_CONTROL/04_HANDOVER/LIVE.md` et `ETAT_REPRISE_AGENT.md`.
2. Vérifier l'autorisation de l'utilisateur, son niveau (A, B ou C) et l'absence d'agent actif (branches, PR ouvertes, commits des dernières 24 h).
3. Remplacer ce fichier et `LIVE.md`, dans le premier commit de la branche de tâche : ID, titre, statut `EN COURS`, agent, branche, autorisation, niveau, périmètre, prochaine action exacte.
4. Avant la PR finale, remettre ce fichier et `LIVE.md` à un état qui reste vrai après la fusion, car la version fusionnée devient celle de la branche principale.

## Actions du propriétaire que les agents ne peuvent pas faire
- Réglages GitHub : confirmer les règles de la branche principale et la suppression automatique des branches fusionnées.
- Confirmer que « Auto-Deploy » est sur Off dans Render.
- Adresse e-mail Git à corriger (signalée par l'audit de TASK-000).
- Sauvegarde ou branche Neon avant le déploiement des migrations 106, 107 et 108.
