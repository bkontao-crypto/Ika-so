# Carte de relais (à écraser après chaque étape)

Premier fichier à lire pour reprendre une tâche interrompue, même en fin de tâche. L'agent l'écrase (aucun historique ici, 25 lignes au plus), puis commit et push, après chaque étape terminée et avant de lancer la suivante.

- Tâche : TASK-014 étape 2 (validation et exécution manuelle des retraits), niveau C
- Agent et session : Claude (session cloud Claude Code, 2026-12-01)
- Branche : `feature/task-014-etape2-execution` (depuis la branche principale `4ad12f1`)
- Étapes :
  - [x] Verrou posé ; référence : `npm test` 771/771 sur PostgreSQL 16 avant toute modification
  - [ ] Migration 110 et retour arrière
  - [ ] Service, routes, interrupteur `payout_manual`
  - [ ] Tests, documentation, fiches de suivi
  - [ ] Vérification finale et CI
- Prochaine action exacte : écrire la migration 110.
- Dernière mise à jour (UTC) : 2026-12-01
