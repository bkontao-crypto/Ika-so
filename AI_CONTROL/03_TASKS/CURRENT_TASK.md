# Tâche en cours

- ID et titre : aucune tâche active. Dernière tâche : TASK-011 étape 4 (routes et écran « Règles de répartition »), `FUSIONNÉE` (PR n°65, commit de fusion `9bd5c0f`). TASK-011 est terminée (PR n°59, 60, 62, 64, 65).
- Statut : aucune tâche `EN COURS`
- Agent actif : aucun
- Branche : aucune
- Autorisation : aucune pour une nouvelle tâche. Une tâche du backlog n'est pas autorisée tant que l'utilisateur ne l'a pas dit.
- Niveau d'accord : sans objet
- Périmètre : néant
- Prochaine action exacte : attendre la décision du propriétaire (fiche `À PROPOSER` TASK-012, lot 4 de la Phase 5, portefeuilles : décisions prises le 2026-11-30, étape 1 à autoriser). Production : l'Auto-Deploy de Render est désactivé (déclaré par le propriétaire le 2026-11-30, 11h41 UTC) ; la migration 107 et les étapes 3 et 4 de TASK-011 ne sont donc pas en ligne tant qu'un déploiement manuel n'a pas eu lieu. Avant ce déploiement : sauvegarde ou branche Neon (la 107 s'applique au démarrage du serveur).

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
