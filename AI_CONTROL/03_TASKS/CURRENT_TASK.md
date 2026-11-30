# Tâche en cours

- ID et titre : aucune tâche active. Dernière tâche : TASK-011 correctifs de l'étape 1 (validation des clés de condition, tri binaire, motif « plafond nul »), PR n°60, `FUSIONNÉE` le 2026-11-30 (commit `024a7ca`), puis clôture documentaire (branche `docs/task-011-cloture`), `FUSIONNÉE` une fois sa PR fusionnée.
- Statut : aucune tâche `EN COURS`
- Agent actif : aucun
- Branche : aucune
- Autorisation : aucune pour une nouvelle tâche. Une tâche du backlog n'est pas autorisée tant que l'utilisateur ne l'a pas dit.
- Niveau d'accord : sans objet
- Périmètre : néant
- Prochaine action exacte : attendre l'autorisation de niveau C du propriétaire pour TASK-011 étape 2 (migration 107, sauvegarde ou branche Neon avant déploiement). À traiter dans cette étape ou la suivante : suivre le cumul des remboursements dans le service de l'étape 3 ; normaliser (casse, espaces) la détection des bénéficiaires en double.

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
