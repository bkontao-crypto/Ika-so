# Tâche en cours

- ID et titre : TASK-013 — resynchronisation des fiches de suivi sur l'état réel (TASK-011 étapes 2 à 4, TASK-012 étapes 1 à 4) et proposition de la suite de l'ordonnance (documentation seule)
- Statut : `EN COURS`
- Agent actif : Claude (session claude.ai, sans exécution locale : aucun `npm test` possible)
- Branche : `docs/task-013-resync-ordonnance` (depuis `main` au commit `4b081ac`)
- Autorisation : « ok fait les 2 » (2026-11-30), après l'état des lieux comparé au cahier d'ordonnance et la proposition de mettre les fiches en ordre et de proposer la suite
- Niveau d'accord : A (documentation seule : aucun code, aucune migration, aucun workflow, aucune dépendance) ; fusion par le propriétaire
- Périmètre : `ETAT_REPRISE_AGENT.md`, `SUIVI_EXECUTION.md` (tableau « Système économique »), `AI_CONTROL/03_TASKS/TASK_BACKLOG.md` (ligne TASK-012, lots suivants à proposer), `AI_CONTROL/09_DECISIONS/APPROVALS.md`, `CURRENT_TASK.md`, `LIVE.md`. Hors périmètre : code, migrations, `ci.yml`, production, Render, Neon, fiches TASK-011 et TASK-012, exécution du script de reprise.
- Prochaine action exacte : corriger les quatre fichiers de suivi, relâcher ce verrou, ouvrir la PR, lire le contrôle `test`.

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
