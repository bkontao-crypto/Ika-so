# Tâche en cours

- ID et titre : TASK-008, TASK-002 lot 2 : lecture du journal financier et écran Owner Center (sans migration)
- Statut : `EN COURS` (serveur fusionné par la PR n°53 ; écran en PR brouillon)
- Agent actif : Claude (claude.ai, projet « Ika So »)
- Branche : `feature/task-008-journal-ecran`
- Autorisation : « CORRIGER TASK-008 » puis « CONTINUER TASK-008 » (2026-11-29). Voir `AI_CONTROL/09_DECISIONS/APPROVALS.md`.
- Niveau d'accord : A (aucune migration, aucun workflow, aucune dépendance) ; l'utilisateur fusionne.
- Périmètre : voir la fiche `AI_CONTROL/03_TASKS/TASK-008_JOURNAL_LECTURE.md`. Reste dans ce lot : écran, test, fiches. Hors périmètre : écriture, export, répartition, retraits, migration, `ci.yml`, production, Neon, Render.
- Limite connue : l'agent n'a pas d'accès à PostgreSQL ni à `npm test` ; les résultats viendront du contrôle `test` de la PR.
- Prochaine action exacte : lire le contrôle `test` de la PR ; si vert, mettre à jour `APPROVALS.md`, le backlog, `SUIVI_EXECUTION.md`, `ETAT_REPRISE_AGENT.md` et la page `docs/` du journal.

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
