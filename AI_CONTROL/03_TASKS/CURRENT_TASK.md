# Tâche en cours

- ID et titre : aucune tâche active. Dernière tâche : TASK-011 étape 2 (migration 107 : règles et répartitions du moteur de répartition), `FUSIONNÉE` (PR n°62, commit de fusion `e4fba2d`, vérification après fusion (Claude Code, 2026-11-30) : `npm test` 743/743 sur PostgreSQL 16 local au commit de fusion `e4fba2d`, `stamp-sw:check` à jour ; 2 contrôles `test` réussis sur la PR n°62). Migration 107 en production : non vérifiée (si l'Auto-Deploy de Render est actif, elle s'applique au démarrage du serveur ; sauvegarde ou branche Neon à confirmer par le propriétaire).
- Statut : aucune tâche `EN COURS`
- Agent actif : aucun
- Branche : aucune
- Autorisation : aucune pour une nouvelle tâche. Une tâche du backlog n'est pas autorisée tant que l'utilisateur ne l'a pas dit.
- Niveau d'accord : sans objet
- Périmètre : néant
- Prochaine action exacte : l'étape 3 de TASK-011 (service et écriture des parts au journal, tests PostgreSQL) est `À PROPOSER` : attendre l'autorisation du propriétaire et son niveau. À traiter dans l'étape 3 : suivre le cumul des remboursements ; normaliser (casse, espaces) la détection des bénéficiaires en double ; ajouter l'origine `SPLIT` au journal ; désactiver l'ancienne version avant d'activer la suivante (un seul index d'activation unique, pas d'activation simultanée dans une même instruction).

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
