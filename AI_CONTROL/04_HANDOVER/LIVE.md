# Carte de relais (à écraser après chaque étape)

Premier fichier à lire pour reprendre une tâche interrompue, même en fin de tâche. L'agent l'écrase (aucun historique ici, 25 lignes au plus), puis commit et push, après chaque étape terminée et avant de lancer la suivante.

- Tâche : TASK-012 étape 3 (écrans des portefeuilles et de l'interrupteur `referral_journal`), `EN COURS`
- Niveau d'accord : A (aucune migration) ; fusion par le propriétaire
- Agent et session : Claude (claude.ai, 2026-11-30)
- Branche : `feature/task-012-etape3-ecrans` (depuis `main` au commit `2488985`)
- Étapes :
  - [x] Prise de tâche (ce commit)
  - [ ] Écrans : `v-wallets.js`, `wallet-format.js`, menu, bloc de l'apporteur, test
  - [ ] Documentation et fiches de reprise
  - [ ] PR en brouillon, lecture du contrôle `test`
- Prochaine action exacte : écrire les écrans et le test.
- Modifications locales non poussées : aucune (travail fait par l'outil GitHub depuis le chat, sans exécution locale)
- Blocage ou décision attendue de l'utilisateur : aucun à ce stade
- Points d'attention pour l'agent entrant : l'agent n'a pas d'exécution locale ici (pas de `npm test`, pas de navigateur) ; l'interrupteur `referral_journal` reste coupé par défaut ; prochaine migration libre : 109.
- Dernière mise à jour (UTC) : 2026-11-30
