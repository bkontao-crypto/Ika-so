# Tâche en cours

- ID et titre : TASK-011 correctifs de l'étape 1 : trois points de `server/lib/split-rules.js` relevés à la revue (validation des clés de condition dans `ruleErrors`, tri sans `localeCompare`, motif « plafond nul »)
- Statut : `EN COURS`
- Agent actif : Claude (claude.ai, projet « Ika So »)
- Branche : `fix/task-011-regles-validation` (depuis `main` au commit `ae69d81`)
- Autorisation : choix du propriétaire du 2026-11-30 (« Vous fusionnez la PR n°59, puis je corrige les points 1 à 3 sur une nouvelle branche »), puis fusion de la PR n°59 à sa demande explicite (« Faites la fusion toi-même »). Voir `AI_CONTROL/09_DECISIONS/APPROVALS.md`.
- Niveau d'accord : A (aucune migration, aucun workflow, aucune dépendance) ; la fusion de cette PR reste à l'utilisateur, sauf nouvel accord explicite de sa part.
- Périmètre : `server/lib/split-rules.js` et `test/split-rules.test.js` (trois correctifs et leurs tests) ; fiches de suivi. Hors périmètre : étape 2 (migration 107), remboursements cumulés, doublons de bénéficiaires sans normalisation, production, Neon, Render.
- Limite connue : l'agent n'a pas accès à PostgreSQL ni à `npm test` ; les résultats viendront du contrôle `test` de la PR.
- Prochaine action exacte : écrire les trois correctifs et leurs tests, puis attendre le contrôle `test` de la PR.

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
