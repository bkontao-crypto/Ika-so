# Tâche en cours

- ID et titre : TASK-014 (préparation) — fiche de tâche du lot 5 de la Phase 5 (retraits, §20.1), documentation seule
- Statut : `EN COURS`
- Agent actif : Claude (session claude.ai, sans exécution locale : aucun `npm test` possible)
- Branche : `docs/task-014-fiche-retraits` (depuis `main` au commit `cf8f1a0`)
- Autorisation : réponses au formulaire du 2026-11-30/12-01 : « Écrire la fiche TASK-014 (PR de documentation, niveau A, sans code) », découpage « Étape 1 : demande et contrôle du solde ; étape 2 : validation et exécution », paiement « les 2 avec interrupteur »
- Niveau d'accord : A (documentation seule : aucun code, aucune migration, aucun workflow, aucune dépendance) ; fusion par le propriétaire
- Périmètre : créer `AI_CONTROL/03_TASKS/TASK-014_RETRAITS.md` ; `APPROVALS.md`, `CURRENT_TASK.md`, `LIVE.md`. Hors périmètre : code, migrations (la 109 n'est pas créée), `ci.yml`, production, Render, Neon, ligne TASK-014 du backlog, exécution de TASK-014.
- Prochaine action exacte : écrire la fiche, consigner l'autorisation, relâcher ce verrou, ouvrir la PR, lire le contrôle `test`.

## Pour démarrer une tâche
1. Lire `AI_CONTROL/00_START_HERE.md`, `AI_CONTROL/04_HANDOVER/LIVE.md` et `ETAT_REPRISE_AGENT.md`.
2. Vérifier l'autorisation de l'utilisateur, son niveau (A, B ou C) et l'absence d'agent actif (branches, PR ouvertes, commits des dernières 24 h).
3. Remplacer ce fichier et `LIVE.md`, dans le premier commit de la branche de tâche : ID, titre, statut `EN COURS`, agent, branche, autorisation, niveau, périmètre, prochaine action exacte.
4. Avant la PR finale, remettre ce fichier et `LIVE.md` à un état qui reste vrai après la fusion, car la version fusionnée devient celle de la branche principale.

## Actions du propriétaire que les agents ne peuvent pas faire
- Réglages GitHub : confirmer les règles de la branche principale et la suppression automatique des branches fusionnées.
- Confirmer que « Auto-Deploy » est sur Off dans Render.
- Adresse e-mail Git à corriger (signalée par l'audit de TASK-000).
- Sauvegarde ou branche Neon avant le déploiement des migrations 106, 107 et 108.
