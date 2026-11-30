# Carte de relais (à écraser après chaque étape)

Premier fichier à lire pour reprendre une tâche interrompue, même en fin de tâche. L'agent l'écrase (aucun historique ici, 25 lignes au plus), puis commit et push, après chaque étape terminée et avant de lancer la suivante.

- Tâche : TASK-011 étape 3, service de répartition et écriture des parts au journal financier
- Niveau d'accord : C par prudence (chemin d'argent) ; fusion de cette PR seulement sur accord explicite
- Agent et session : Claude (claude.ai, projet « Ika So »)
- Branche, PR, dernier commit poussé : `feature/task-011-service-repartition` (depuis `main` au commit `e4fba2d`), PR non ouverte
- Étapes :
  - [x] PR n°62 (migration 107) fusionnée sur demande explicite, commit `e4fba2d` ; 2 contrôles `test` réussis sur `1718d44`
  - [x] verrou (aucune autre PR ouverte)
  - [x] lecture de `split-rules.js`, `payments.js`, `financial-journal.js`, migrations 100 et 106
  - [ ] décisions du propriétaire (2 questions, voir ci-dessous)
  - [ ] code : `server/services/revenue-split.js`, branchement dans `server/services/index.js`, origine `SPLIT` et totaux dans `financial-journal.js`, test PostgreSQL
  - [ ] fiches, PR, contrôle `test`
- Plan retenu (sans modifier `payments.js`) : envelopper `payments.setOrderHooks` dans `services/index.js` avant `createOrders` ; `onPaid` (appelé une fois par `apply`) répartit chaque ligne de commande avec `computeSplit` ; `onRefunded` écrit les reprises (remboursement complet seulement : les partiels sont déjà ignorés par le webhook). Idempotence : une ligne `ika_split_allocations` par paiement. Totaux du journal : écritures d'origine `SPLIT` exclues (décision 4).
- Questions en attente : (1) type d'écriture des bénéficiaires (`THIRD_PARTY_DUE` pour tous, ou nouveau champ de type sur la règle = migration 108) ; (2) si la répartition échoue : ne pas bloquer le paiement (reprise ultérieure) ou bloquer
- Prochaine action exacte : attendre les réponses, puis écrire `server/services/revenue-split.js`
- Modifications locales non poussées : aucune ; aucun code de l'étape 3 écrit
- Tests : aucun exécuté (pas d'accès à PostgreSQL ni à `npm test`)
- Dernière mise à jour (UTC) : 2026-11-30
