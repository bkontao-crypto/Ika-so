# Tâche en cours

- ID et titre : TASK-012 étape 2 (commissions d'apporteurs écrites au journal à la validation, migration 108)
- Statut : `EN COURS`
- Agent actif : Claude (session claude.ai, 2026-11-30)
- Branche : `feature/task-012-etape2-journal`
- Autorisation : formulaire du 2026-11-30, « TASK-012 étape 2 (migration 108 éventuelle, niveau C) » (voir `APPROVALS.md`)
- Niveau d'accord : C (migration) : le propriétaire fusionne
- Périmètre : migration 108 et retour arrière, service et interrupteur coupé par défaut, tests, documentation, fiches. Aucun écran de portefeuille, aucune reprise d'historique, aucun déploiement.
- Prochaine action exacte : écrire la migration 108, le service et le test PostgreSQL.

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
