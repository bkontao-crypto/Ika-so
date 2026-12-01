# Carte de relais (à écraser après chaque étape)

Premier fichier à lire pour reprendre une tâche interrompue, même en fin de tâche. L'agent l'écrase (aucun historique ici, 25 lignes au plus), puis commit et push, après chaque étape terminée et avant de lancer la suivante.

feature/task-014-etape2-execution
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

- Tâche : TASK-014 étape 2 (validation, exécution manuelle, écriture PAYOUT liée), EN COURS, niveau C probable (migration 110)
- Agent et session : Claude (chat claude.ai, 2026-12-01), connecteur GitHub, aucun `npm test` possible depuis cette session
- Branche, PR : `feature/task-014-etape2-validation-execution` (depuis `main` `4ad12f1`) ; PR pas encore ouverte
- Étapes :
  - [x] verrou pris ; aucune PR ouverte ; `main` au commit `4ad12f1` (PR n°80 fusionnée) ; migration 109 relue, dernière sur `main`
  - [ ] migration 110 et retour arrière 110
  - [ ] règles pures, service, routes, interrupteur `payout_manual`
  - [ ] lecture du journal : origine `PAYOUT` et groupe `payout` hors du net
  - [ ] tests (règles sans base, PostgreSQL de bout en bout)
  - [ ] documentation (`docs/RETRAITS.md`, fiches, backlog, SUIVI) puis PR
- Prochaine action exacte : écrire les fichiers ci-dessus sur la branche, puis ouvrir la PR (niveau C) et lire son contrôle `test`.
- Modifications locales non poussées : aucune (tout est écrit directement sur la branche)
- Blocage ou décision attendue de l'utilisateur : aucun pour l'instant ; la fusion de la PR sera son clic ; questions 7 (réglementation Mali) et 8 (reprise des commissions) toujours à sa charge avant d'ouvrir les retraits
- Points d'attention pour l'agent entrant : rien n'a pu être exécuté par cet agent ; seule la CI GitHub fera tourner les tests. Si la branche existe sans PR, relire les fichiers poussés avant de continuer.
main
- Dernière mise à jour (UTC) : 2026-12-01
