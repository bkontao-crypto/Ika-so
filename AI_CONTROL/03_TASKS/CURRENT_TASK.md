# Tâche en cours

- ID et titre : aucune (verrou libre). Dernière tâche : TASK-014 étape 2, validation et exécution manuelle des retraits.
- Statut : `LIBRE`
- Agent actif : aucun
- Branche : aucune
- Autorisation : TASK-014 étape 2 exécutée sur `main` via les PR n°83 et n°85 (migration 110). Étapes 3 (écrans) et 4 (API fournisseur) non autorisées.
- Prochaine action exacte : le propriétaire décide s'il autorise l'étape 3. Avant toute ouverture réelle des retraits : confirmation réglementaire au Mali et reprise des commissions (voir fiche TASK-014, questions 7 et 8).

## Pour démarrer une tâche
1. Lire `AI_CONTROL/00_START_HERE.md`, `AI_CONTROL/04_HANDOVER/LIVE.md` et `ETAT_REPRISE_AGENT.md`.
2. Vérifier l'autorisation de l'utilisateur, son niveau (A, B ou C) et l'absence d'agent actif (branches, PR ouvertes, commits des dernières 24 h).
3. Remplacer ce fichier et `LIVE.md`, dans le premier commit de la branche de tâche : ID, titre, statut `EN COURS`, agent, branche, autorisation, niveau, périmètre, prochaine action exacte.
4. Avant la PR finale, remettre ce fichier et `LIVE.md` à un état qui reste vrai après la fusion, car la version fusionnée devient celle de la branche principale.

## Actions du propriétaire que les agents ne peuvent pas faire
- Réglages GitHub : confirmer les règles de la branche principale et la suppression automatique des branches fusionnées.
- Confirmer que « Auto-Deploy » est sur Off dans Render.
- Adresse e-mail Git à corriger (signalée par l'audit de TASK-000).
- Sauvegarde ou branche Neon avant le déploiement des migrations 106 à 109 (et 110 après fusion).
