# Tâche en cours

- ID et titre : aucune tâche active. Dernière tâche : TASK-012 étape 1 (portefeuilles, lecture des soldes, sans migration), `FUSIONNÉE` avec l'accord du propriétaire le 2026-11-30 (PR n°68). Statut de vérification : RÉALISÉ, VÉRIFIÉ EN BAC À SABLE le 2026-11-30 (`npm test` 751/751 sur PostgreSQL 16.15, voir `ETAT_REPRISE_AGENT.md`) ; production non vérifiée.
- Statut : aucune tâche `EN COURS`
- Agent actif : aucun
- Branche : aucune
- Autorisation : aucune pour une nouvelle tâche. Une tâche du backlog n'est pas autorisée tant que l'utilisateur ne l'a pas dit.
- Niveau d'accord : sans objet
- Périmètre : néant
- Prochaine action exacte : attendre l'autorisation du propriétaire pour TASK-012 étape 2 (migration 108 éventuelle, niveau C) ou étape 3 (écrans), fiche `AI_CONTROL/03_TASKS/TASK-012_PORTEFEUILLES.md`. Production : l'Auto-Deploy de Render est désactivé (déclaré le 2026-11-30) ; les migrations 106 et 107 et les routes de portefeuille ne sont pas en ligne tant qu'un déploiement manuel n'a pas eu lieu. Avant ce déploiement : sauvegarde ou branche Neon.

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
