# Carte de relais (à écraser après chaque étape)

Premier fichier à lire pour reprendre une tâche interrompue, même en fin de tâche. L'agent l'écrase (aucun historique ici, 25 lignes au plus), puis commit et push, après chaque étape terminée et avant de lancer la suivante.

- Tâche : aucune en cours. Dernière tâche : resynchronisation des fiches après la fusion de TASK-014 étape 1 (documentation seule, niveau A, autorisée par le propriétaire le 2026-12-01)
- Agent et session : Claude (chat claude.ai, relève du 2026-12-01), lecture et écriture via le connecteur GitHub ; aucun `npm test` lancé
- Branche, PR : `docs/task-014-etape1-fusionnee` (depuis `main` `74cdb1d`), PR de documentation à fusionner par le propriétaire
- Étapes :
  - [x] PR n°79 (TASK-014 étape 1, migration 109) FUSIONNÉE par le propriétaire le 2026-12-01 à 00h57 UTC (commit de fusion `74cdb1d`) ; 2 contrôles `test` réussis sur `e9b171f` (conclusion relue, détail non lu)
  - [x] `LIVE.md`, `CURRENT_TASK.md`, `ETAT_REPRISE_AGENT.md` remis à l'état vrai après la fusion
  - [ ] fusion de cette PR de documentation par le propriétaire
  - [ ] `SUIVI_EXECUTION.md`, fiche `TASK-014_RETRAITS.md` et `TASK_BACKLOG.md` : non relus par cet agent, à vérifier (mentions « à fusionner » possibles)
- Prochaine action exacte : le propriétaire fusionne cette PR, puis autorise ou non l'étape 2 de TASK-014 (validation et exécution manuelle, niveau C probable, migration 110 à revérifier) ; l'agent ne code rien avant.
- Modifications locales non poussées : aucune
- Blocage ou décision attendue de l'utilisateur : autorisation de l'étape 2 ; sauvegarde ou branche Neon avant tout déploiement (106 à 109 s'appliquent au démarrage) ; questions 7 (confirmation réglementaire au Mali) et 8 (reprise des commissions) avant d'ouvrir les retraits ; formulations d'accord de TASK-012 étapes 1, 3 et 4 à confirmer pour `APPROVALS.md`
- Points d'attention pour l'agent entrant : la PR n°79 annonce 771/771 sur PostgreSQL 16 dans le bac à sable de l'agent précédent ; non revérifié depuis. Un moyen de paiement en attente de vérification n'empêche pas la demande, il empêchera le versement (étape 2) ; seuil de seconde validation stocké mais appliqué à l'étape 2 ; l'étape 2 demandera probablement une migration (lien écriture `PAYOUT` ↔ demande, unicité).
- Dernière mise à jour (UTC) : 2026-12-01
