# Tâche en cours

- ID et titre : TASK-011 étape 2 — migration 107 (règles et répartitions du moteur de répartition des revenus)
- Statut : `EN COURS`
- Agent actif : Claude (claude.ai, projet « Ika So »)
- Branche : `feature/task-011-migration-107`
- Autorisation : formulaire du 2026-11-30 (« Oui, niveau C accordé » : migration 107, sans déploiement ni fusion par l'agent), niveau C (expire à la fusion)
- Niveau d'accord : C
- Périmètre : `migrations/107_repartition_revenus.sql`, `scripts/rollback/107_repartition_revenus_down.sql`, `test/split-rules-pg.test.js`, fiches de suivi. Aucun service, aucune route, aucun écran (étapes 3 et 4), aucun déploiement.
- Prochaine action exacte : écrire la migration, le retour arrière et le test, puis PR (fusion par le propriétaire).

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
