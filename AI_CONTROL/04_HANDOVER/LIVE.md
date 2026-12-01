# Carte de relais (à écraser après chaque étape)

Premier fichier à lire pour reprendre une tâche interrompue, même en fin de tâche. L'agent l'écrase (aucun historique ici, 25 lignes au plus), puis commit et push, après chaque étape terminée et avant de lancer la suivante.

- Tâche : aucune en cours. Dernière tâche : TASK-014 (préparation), fiche de tâche des retraits (lot 5 de la Phase 5), documentation seule, niveau A, statut de la fiche `À PROPOSER`
- Agent et session : Claude (chat claude.ai, 2026-12-01), sans exécution locale
- Branche, PR : `docs/task-014-fiche-retraits` (depuis `main` `cf8f1a0`), PR de documentation à fusionner par le propriétaire
- Étapes :
  - [x] verrou pris ; aucune PR ouverte ; `main` au commit `cf8f1a0` (PR n°76 fusionnée)
  - [x] fiche `AI_CONTROL/03_TASKS/TASK-014_RETRAITS.md` écrite ; autorisation consignée dans `APPROVALS.md` ; verrou et relais relâchés
  - [ ] PR ouverte et contrôle `test` lu (voir la PR)
  - [ ] fusion par le propriétaire
- Prochaine action exacte : le propriétaire fusionne la PR, répond aux 9 questions de la fiche TASK-014, puis autorise l'étape 1 (niveau C probable, migration 109) ; l'agent ne code rien sans cette autorisation.
- Modifications locales non poussées : aucune
- Blocage ou décision attendue de l'utilisateur : réponses aux questions de la fiche TASK-014 ; autorisation de l'étape 1 ; exécution du script de reprise des commissions (prérequis des soldes, `docs/REPRISE_COMMISSIONS_JOURNAL.md`) ; formulations d'accord de TASK-012 étapes 1, 3 et 4 à confirmer pour `APPROVALS.md`
- Points d'attention pour l'agent entrant : documentation seule, ni code ni migration touchés ; la ligne TASK-014 du backlog n'est pas mise à jour par cette PR (à faire dans une PR de suivi) ; le code n'a pas été relu pour la fiche ; aucun `npm test` lancé par l'agent. Décisions du propriétaire : étape 1 = demande et contrôle du solde, étape 2 = validation et exécution ; deux modes de paiement (manuel contrôlé et via l'API du fournisseur), chacun derrière un interrupteur.
- Dernière mise à jour (UTC) : 2026-12-01
