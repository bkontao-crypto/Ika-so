# Tâche en cours

feature/task-014-etape2-execution
- ID et titre : TASK-014 étape 2, retraits : validation et exécution manuelle
- Statut : `EN COURS`
- Agent actif : Claude (session cloud Claude Code, 2026-12-01)
- Branche : `feature/task-014-etape2-execution` (depuis la branche principale, commit `4ad12f1`)
- Autorisation : « CONTINUER TASK-014 étape 2 » (2026-12-01), niveau C (migration 110) ; voir `APPROVALS.md`
- Périmètre : migration 110 et retour arrière, vérification du moyen de paiement, validation, rejet, seconde validation, exécution manuelle, écritures `PAYOUT` et `PROVIDER_FEE`, régularisation, interrupteur `payout_manual`, tests, documentation. Hors périmètre : écrans (étape 3), API fournisseur (étape 4), production.
- Prochaine action exacte : voir `AI_CONTROL/04_HANDOVER/LIVE.md`.

- ID et titre : TASK-014 étape 2, retraits : validation, exécution manuelle, écriture PAYOUT liée, frais du fournisseur, régularisation (cahier d'ordonnance §20.1, §19, §26)
- Statut : `EN COURS`
- Agent actif : Claude (chat claude.ai, projet « Ika So », session du 2026-12-01), via le connecteur GitHub ; aucune exécution locale possible (pas de `npm test` par l'agent)
- Branche : `feature/task-014-etape2-validation-execution` (depuis `main` `4ad12f1`)
- Autorisation : « CONTINUER TASK-014 étape 2 » (propriétaire, 2026-12-01), niveau C probable (migration 110) : fusion par le clic du propriétaire
- Périmètre : migration 110 additive, retour arrière 110, règles, service, routes, interrupteur `payout_manual` coupé par défaut, tests, documentation. Hors périmètre : mode via l'API du fournisseur (étape 4), écrans (étape 3), production, Neon, Render, exécution de la reprise des commissions, ouverture réelle des retraits
- Prochaine action exacte : terminer le code et les tests sur la branche, ouvrir la PR (niveau C), lire le contrôle `test` de GitHub, puis remettre ce fichier et `LIVE.md` à l'état « verrou libre » avant la fusion
main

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
