# Tâche en cours

- ID et titre : TASK-011 étape 1, règles pures du moteur de répartition (sans migration)
- Statut : `EN COURS`
- Agent actif : Claude Code (session du 2026-11-29 soir)
- Branche : `feature/task-011-regles-repartition` (depuis la branche principale au commit `8cb12e5`)
- Autorisation : « CONTINUER TASK-011 étape 1 » (2026-11-29, 21h52 UTC). Voir `AI_CONTROL/09_DECISIONS/APPROVALS.md`.
- Niveau d'accord : A (aucune migration, aucun workflow, aucune dépendance) ; l'utilisateur fusionne.
- Périmètre : `server/lib/split-rules.js`, `test/split-rules.test.js`, fiches de suivi. Hors périmètre : base de données, migration 107, service, routes, écran, `ci.yml`, production, Neon, Render.
- Prochaine action exacte : écrire les règles pures et leurs tests, lancer `npm test`.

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
