# Tâche en cours

- ID et titre : clôture documentaire de TASK-011 (correctifs de l'étape 1, PR n°60 fusionnée)
- Statut : `EN COURS`
- Agent actif : Claude (claude.ai, projet « Ika So »)
- Branche : `docs/task-011-cloture`
- Autorisation : « Prochaine tâche » du propriétaire, le 2026-11-30, niveau A (documentation seulement ; expire à la fusion)
- Niveau d'accord : A
- Périmètre : `LIVE.md`, `CURRENT_TASK.md`, ligne TASK-011 et tableau « Agents » du backlog, `ETAT_REPRISE_AGENT.md`. Aucun code, aucune migration.
- Prochaine action exacte : corriger les lignes périmées, remettre ce fichier et `LIVE.md` à « aucune tâche active », puis PR.

## Pour démarrer une tâche
1. Lire `AI_CONTROL/00_START_HERE.md`, `AI_CONTROL/04_HANDOVER/LIVE.md` et `ETAT_REPRISE_AGENT.md`.
2. Vérifier l'autorisation de l'utilisateur, son niveau (A, B ou C) et l'absence d'agent actif (branches, PR ouvertes, commits des dernières 24 h).
3. Remplacer ce fichier et `LIVE.md`, dans le premier commit de la branche de tâche : ID, titre, statut `EN COURS`, agent, branche, autorisation, niveau, périmètre, prochaine action exacte.
4. Avant la PR finale, remettre ce fichier et `LIVE.md` à un état qui reste vrai après la fusion, car la version fusionnée devient celle de la branche principale.

## Actions du propriétaire que les agents ne peuvent pas faire
- Réglages GitHub : confirmer les règles de la branche principale et la suppression automatique des branches fusionnées.
- Confirmer que « Auto-Deploy » est sur Off dans Render.
- Adresse e-mail Git à corriger (signalée par l'audit de TASK-000).
- Sauvegarde ou branche Neon avant le déploiement de la migration 106.
