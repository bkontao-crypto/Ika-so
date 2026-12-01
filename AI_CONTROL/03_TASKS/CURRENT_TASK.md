# Tâche en cours

- ID et titre : aucune (verrou libre). Dernière tâche : resynchronisation des fiches après la fusion de TASK-014 étape 1 (demandes de retrait et contrôle du solde, migration 109, PR n°79 fusionnée le 2026-12-01 à 00h57 UTC).
- Statut : `LIBRE`
- Agent actif : aucun
- Branche : aucune
- Autorisation : aucune tâche de code autorisée au-delà de TASK-014 étape 1 ; l'étape 2 (validation et exécution manuelle) reste à autoriser.
- Prochaine action exacte : aucune pour l'agent ; le propriétaire fusionne la PR de documentation `docs/task-014-etape1-fusionnee`, puis décide de l'étape 2 (voir la fiche TASK-014 et `ETAT_REPRISE_AGENT.md` §4).

## Pour démarrer une tâche
1. Lire `AI_CONTROL/00_START_HERE.md`, `AI_CONTROL/04_HANDOVER/LIVE.md` et `ETAT_REPRISE_AGENT.md`.
2. Vérifier l'autorisation de l'utilisateur, son niveau (A, B ou C) et l'absence d'agent actif (branches, PR ouvertes, commits des dernières 24 h).
3. Remplacer ce fichier et `LIVE.md`, dans le premier commit de la branche de tâche : ID, titre, statut `EN COURS`, agent, branche, autorisation, niveau, périmètre, prochaine action exacte.
4. Avant la PR finale, remettre ce fichier et `LIVE.md` à un état qui reste vrai après la fusion, car la version fusionnée devient celle de la branche principale.

## Actions du propriétaire que les agents ne peuvent pas faire
- Réglages GitHub : confirmer les règles de la branche principale et la suppression automatique des branches fusionnées.
- Confirmer que « Auto-Deploy » est sur Off dans Render.
- Adresse e-mail Git à corriger (signalée par l'audit de TASK-000).
- Sauvegarde ou branche Neon avant le déploiement des migrations 106 à 109.
