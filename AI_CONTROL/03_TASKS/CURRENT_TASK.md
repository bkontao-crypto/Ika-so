# Tâche en cours

- ID et titre : TASK-012 étape 1 — portefeuilles de suivi des commissions, LECTURE DES SOLDES (Phase 5, lot 4, cahier d'ordonnance §20, sans les retraits)
- Statut : `EN COURS`
- Agent actif : Claude (session claude.ai, sans exécution locale : aucun `npm test` possible)
- Branche : `feature/task-012-portefeuilles-lecture` (depuis `main` au commit `42ccc93`)
- Autorisation : « CONTINUER TASK-012 étape 1 » (propriétaire, conversation du 2026-11-30) ; mode choisi : coder depuis le chat, PR brouillon, `RÉALISÉ, NON VÉRIFIÉ`
- Niveau d'accord : A (lecture seule, sans migration)
- Périmètre : `server/services/wallets.js`, `server/routes/economy-wallets.js`, montage dans `server/app.js`, `test/wallet-lecture-pg.test.js`, `docs/PORTEFEUILLES.md`, fiches de suivi. Hors périmètre : migration, écriture au journal, retraits, écrans, reprise de l'historique (étapes 2 à 4 de la fiche TASK-012).
- Prochaine action exacte : lancer `npm test` sur PostgreSQL 16 local (aucun test n'a été exécuté), corriger si besoin, puis sortir la PR du brouillon sur approbation du propriétaire.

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
