# Carte de relais (à écraser après chaque étape)

Premier fichier à lire pour reprendre une tâche interrompue, même en fin de tâche. L'agent l'écrase (aucun historique ici, 25 lignes au plus), puis commit et push, après chaque étape terminée et avant de lancer la suivante.

- Tâche : aucune en cours. Dernière tâche : suivi de TASK-014, resynchronisation des fiches après la fusion de la fiche des retraits (PR n°77), documentation seule, niveau A
- Agent et session : Claude (Claude Code, session cloud du 2026-12-01)
- Branche, PR : `docs/task-014-suivi` (depuis `main` `223ad44`), PR de documentation à fusionner par le propriétaire
- Étapes :
  - [x] verrou vérifié ; aucune PR ouverte ; `main` au commit `223ad44` (PR n°77 fusionnée)
  - [x] fiche TASK-014, backlog (TASK-013 et TASK-014), `ETAT_REPRISE_AGENT.md`, `SUIVI_EXECUTION.md`, `CURRENT_TASK.md`, `APPROVALS.md` mis à jour
  - [ ] fusion par le propriétaire
- Prochaine action exacte : le propriétaire fusionne cette PR, puis autorise ou non l'étape 1 de TASK-014 (« CONTINUER TASK-014 étape 1 », niveau C probable, migration 109 à revérifier) ; l'agent ne code rien sans cette autorisation.
- Modifications locales non poussées : aucune
- Blocage ou décision attendue de l'utilisateur : autorisation de l'étape 1 ; confirmation réglementaire au Mali (question 7) et reprise des commissions (question 8) avant d'ouvrir les retraits ; formulations d'accord de TASK-012 étapes 1, 3 et 4 à confirmer pour `APPROVALS.md`
- Points d'attention pour l'agent entrant : documentation seule, ni code ni migration ; aucun `npm test` lancé. Les 9 réponses figuraient déjà dans la fiche (commit `b0aa869`) et concordent avec le message du propriétaire du 2026-12-01 à 00h26 UTC.
- Dernière mise à jour (UTC) : 2026-12-01
