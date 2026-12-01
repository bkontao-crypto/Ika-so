# Carte de relais (à écraser après chaque étape)

Premier fichier à lire pour reprendre une tâche interrompue, même en fin de tâche. L'agent l'écrase (aucun historique ici, 25 lignes au plus), puis commit et push, après chaque étape terminée et avant de lancer la suivante.

- Tâche : aucune en cours. Dernière tâche : TASK-014 étape 1, demandes de retrait et contrôle du solde, niveau C (migration 109)
- Agent et session : Claude (Claude Code, session cloud du 2026-12-01), PostgreSQL 16 dans le bac à sable
- Branche, PR : `feature/task-014-etape1-demandes` (depuis `main` `90c2d58`), PR n°79, à fusionner par le clic du propriétaire
- Étapes :
  - [x] verrou pris ; aucune PR ouverte ; `economie.retraits` existait (098) ; `PAYOUT` et `PROVIDER_FEE` acceptés par la 106
  - [x] migration 109 et retour arrière : appliquée, retirée, réappliquée, relancée sans effet
  - [x] règles, service, routes, interrupteur `payouts` coupé par défaut, seuils par devise ; aucun versement, aucune écriture au journal
  - [x] tests : `npm test` 771/771 (0 échec, 0 ignoré), `stamp-sw:check` à jour ; `test/apporteurs-pg.test.js` adapté (retour arrière 109 avant 104)
  - [x] `docs/RETRAITS.md`, fiche TASK-014, backlog, `SUIVI_EXECUTION.md`, `ETAT_REPRISE_AGENT.md`, `scripts/rollback/LISEZ-MOI.md` ; verrou relâché
  - [ ] fusion par le propriétaire (niveau C)
- Prochaine action exacte : le propriétaire fusionne la PR n°79, puis autorise ou non l'étape 2 (validation et exécution manuelle) ; l'agent ne code rien avant.
- Modifications locales non poussées : aucune
- Blocage ou décision attendue de l'utilisateur : fusion de la PR n°79 ; sauvegarde ou branche Neon avant tout déploiement (106 à 109 s'appliquent au démarrage) ; questions 7 et 8 de la fiche avant d'ouvrir les retraits
- Points d'attention pour l'agent entrant : un moyen de paiement en attente de vérification n'empêche pas la demande, il empêchera le versement (étape 2) ; seuil de seconde validation stocké mais appliqué à l'étape 2 ; l'étape 2 demandera probablement une migration (lien écriture `PAYOUT` ↔ demande, unicité).
- Dernière mise à jour (UTC) : 2026-12-01
