# Tâche en cours

- ID et titre : TASK-010, correctif d'affichage de l'écran Journal financier (débordement en largeur)
- Statut : `EN COURS`
- Agent actif : Claude Code (session du 2026-11-29 soir)
- Branche : `fix/task-010-journal-debordement` (depuis la branche principale au commit `b2c5472`)
- Autorisation : formulaire du 2026-11-29 vers 21h30 UTC, réponse « Corriger maintenant ». Voir `AI_CONTROL/09_DECISIONS/APPROVALS.md`.
- Niveau d'accord : A (aucune migration, aucun workflow, aucune dépendance) ; l'utilisateur fusionne.
- Périmètre : `public/js/owner/v-journal.js` (bloc du tableau), `test/journal-ecran.test.js`, fiches de suivi. Hors périmètre : toute autre vue, CSS commun, serveur, migrations, `ci.yml`, production, Neon, Render.
- Prochaine action exacte : corriger le bloc du tableau, ajouter le test, lancer `npm test` et revérifier dans le navigateur.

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
