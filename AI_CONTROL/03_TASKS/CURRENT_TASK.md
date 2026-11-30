# Tâche en cours

- ID et titre : TASK-011 étape 3, service du moteur de répartition et écriture des parts au journal
- Statut : `EN COURS`
- Agent actif : Claude Code (reprise du 2026-11-30)
- Branche : `feature/task-011-etape3-service` (depuis la branche principale au commit `eb9a47b`)
- Autorisation : « Fusion et je vous autorise l'étape 3 » (2026-11-30, 11h07 UTC). Voir `AI_CONTROL/09_DECISIONS/APPROVALS.md`.
- Niveau d'accord : A (aucune migration : l'origine du journal est un texte libre ; aucun workflow ; aucune dépendance) ; l'utilisateur fusionne.
- Périmètre : `server/services/revenue-split.js` (nouveau), branchement dans `server/services/orders.js` et `server/services/index.js`, totaux du journal (`server/services/financial-journal.js`), `server/lib/split-rules.js` (doublons normalisés), tests, fiches. Hors périmètre : migration, routes, écran (étape 4), `ci.yml`, production, Neon, Render.
- Prochaine action exacte : écrire le service et ses tests PostgreSQL.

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
