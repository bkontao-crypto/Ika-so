# Tâche en cours

- ID et titre : TASK-014 étape 1 : demandes de retrait et contrôle du solde (Phase 5 lot 5, §20.1)
- Statut : `EN COURS`
- Agent actif : Claude (Claude Code, session cloud du 2026-12-01)
- Branche : `feature/task-014-etape1-demandes` (depuis `main` `90c2d58`)
- Autorisation : « CONTINUER TASK-014 étape 1 » (2026-12-01) ; niveau C (migration 109) : le propriétaire fusionne par son clic
- Périmètre : migration 109 (demandes de retrait et moyens de paiement) et son retour arrière ; service, routes, interrupteur général `payouts` coupé par défaut, seuils par devise, permission `economie.retraits` (existante, migration 098) ; tests PostgreSQL ; documentation. Exclu : versement, écriture au journal, écrans, interrupteurs `payout_manual` et `payout_provider` (étapes 2 à 4), production, Neon, Render, `ci.yml`
- Prochaine action exacte : écrire la migration 109, puis le service et les routes.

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
