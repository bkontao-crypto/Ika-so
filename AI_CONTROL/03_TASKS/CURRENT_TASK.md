# Tâche en cours

- ID et titre : TASK-011 étape 4, routes et écran Owner Center « Règles de répartition »
- Statut : `EN COURS`
- Agent actif : Claude Code (reprise du 2026-11-30)
- Branche : `feature/task-011-etape4-ecran` (depuis la branche principale au commit `894c06f`)
- Autorisation : « fusion et j'autorise l'étape 4 » (2026-11-30, 11h27 UTC). Voir `AI_CONTROL/09_DECISIONS/APPROVALS.md`.
- Niveau d'accord : A (aucune migration, aucun workflow, aucune dépendance) ; l'utilisateur fusionne.
- Périmètre : `server/routes/economy-split.js` (nouveau), montage dans `server/app.js`, compléments de `server/services/revenue-split.js` (liste, simulation, interrupteur, journal d'audit), `public/js/owner/v-split.js` (nouveau), menu Owner Center, ventilation dans l'écran du journal, tests, fiches. Hors périmètre : migration, `ci.yml`, production, Neon, Render.
- Prochaine action exacte : écrire les routes, l'écran et leurs tests.

## Pour démarrer une tâche
1. Lire `AI_CONTROL/00_START_HERE.md`, `AI_CONTROL/04_HANDOVER/LIVE.md` et `ETAT_REPRISE_AGENT.md`.
2. Vérifier l'autorisation de l'utilisateur, son niveau (A, B ou C) et l'absence d'agent actif (branches, PR ouvertes, commits des dernières 24 h).
3. Remplacer ce fichier et `LIVE.md`, dans le premier commit de la branche de tâche : ID, titre, statut `EN COURS`, agent, branche, autorisation, niveau, périmètre, prochaine action exacte.
4. Avant la PR finale, remettre ce fichier et `LIVE.md` à un état qui reste vrai après la fusion, car la version fusionnée devient celle de la branche principale.

## Actions du propriétaire que les agents ne peuvent pas faire
- Réglages GitHub : confirmer les règles de la branche principale et la suppression automatique des branches fusionnées.
- Confirmer que « Auto-Deploy » est sur Off dans Render.
- Adresse e-mail Git à corriger (signalée par l'audit de TASK-000).
- Sauvegarde ou branche Neon avant le déploiement des migrations 106 et 107.
