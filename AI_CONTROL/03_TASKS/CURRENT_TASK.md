# Tâche en cours

- ID et titre : TASK-011 étape 3, service de répartition et écriture des parts au journal financier
- Statut : `EN COURS`
- Agent actif : Claude (claude.ai, projet « Ika So »)
- Branche : `feature/task-011-service-repartition` (depuis `main` au commit `e4fba2d`, après fusion de la PR n°62)
- Autorisation : « Fusionne toi meme et commencez l'étape 3 » (2026-11-30). Voir `AI_CONTROL/09_DECISIONS/APPROVALS.md`.
- Niveau d'accord : C par prudence (chemin d'argent : encaissement et remboursement). Pas de fusion par l'agent sans accord explicite pour cette PR.
- Périmètre : voir `AI_CONTROL/03_TASKS/TASK-011_REPARTITION.md`, étape 3. Hors périmètre : écran (étape 4), portefeuilles, retraits, `ci.yml`, production, Neon, Render, déploiement.
- Limite connue : l'agent n'a ni PostgreSQL ni `npm test` dans cette session ; les résultats viendront du contrôle `test` de la PR.
- Prochaine action exacte : lire `server/lib/split-rules.js`, `server/services/payments.js` et `server/services/financial-journal.js`, puis fixer le point d'accroche et le sens des écritures de parts.

## Pour démarrer une tâche
1. Lire `AI_CONTROL/00_START_HERE.md`, `AI_CONTROL/04_HANDOVER/LIVE.md` et `ETAT_REPRISE_AGENT.md`.
2. Vérifier l'autorisation de l'utilisateur, son niveau (A, B ou C) et l'absence d'agent actif (branches, PR ouvertes, commits des dernières 24 h).
3. Remplacer ce fichier et `LIVE.md`, dans le premier commit de la branche de tâche : ID, titre, statut `EN COURS`, agent, branche, autorisation, niveau, périmètre, prochaine action exacte.
4. Avant la PR finale, remettre ce fichier et `LIVE.md` à un état qui reste vrai après la fusion, car la version fusionnée devient celle de la branche principale.

## Actions du propriétaire que les agents ne peuvent pas faire
- Réglages GitHub : confirmer les règles de la branche principale et la suppression automatique des branches fusionnées.
- Confirmer que « Auto-Deploy » est sur Off dans Render.
- Adresse e-mail Git à corriger (signalée par l'audit de TASK-000).
- Sauvegarde ou branche Neon avant le déploiement des migrations 106 et 107 (la PR n°62 est fusionnée : un déploiement appliquerait la 107).
