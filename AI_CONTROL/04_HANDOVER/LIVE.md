# Carte de relais (à écraser après chaque étape)

Premier fichier à lire pour reprendre une tâche interrompue, même en fin de tâche. L'agent l'écrase (aucun historique ici, 25 lignes au plus), puis commit et push, après chaque étape terminée et avant de lancer la suivante.

- Tâche : TASK-014 étape 1, demandes de retrait et contrôle du solde, niveau C (migration 109)
- Agent et session : Claude (Claude Code, session cloud du 2026-12-01), PostgreSQL 16 dans le bac à sable
- Branche, PR : `feature/task-014-etape1-demandes` (depuis `main` `90c2d58`), PR en brouillon
- Étapes :
  - [x] verrou pris ; aucune PR ouverte ; `main` au commit `90c2d58` (PR n°78 fusionnée) ; migration 109 libre ; `economie.retraits` existe (098) ; `PAYOUT` et `PROVIDER_FEE` acceptés par la 106
  - [x] migration 109 et retour arrière (appliquée, retirée, réappliquée, relancée sans effet, PostgreSQL 16)
  - [x] service, routes, interrupteur, seuils (`server/lib/payout-rules.js`, `server/services/payouts.js`, `server/routes/economy-payouts.js`, `server/app.js`) ; tests `payout-rules` et `payouts-pg` réussis
  - [ ] tests PostgreSQL, `npm test`, 109 appliquée, retirée, réappliquée
  - [ ] documentation et fiches de suivi ; PR prête pour le clic du propriétaire
- Prochaine action exacte : `npm test` complet, `stamp-sw:check`, puis documentation `docs/RETRAITS.md` et fiches de suivi.
- Modifications locales non poussées : aucune
- Blocage ou décision attendue de l'utilisateur : aucun pour l'étape 1 ; avant d'ouvrir les retraits : questions 7 et 8 de la fiche
- Dernière mise à jour (UTC) : 2026-12-01
