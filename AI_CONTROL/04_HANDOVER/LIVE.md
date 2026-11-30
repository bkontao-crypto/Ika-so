# Carte de relais (à écraser après chaque étape)

Premier fichier à lire pour reprendre une tâche interrompue, même en fin de tâche. L'agent l'écrase (aucun historique ici, 25 lignes au plus), puis commit et push, après chaque étape terminée et avant de lancer la suivante.

- Tâche : TASK-012 étape 4 (reprise des commissions validées sans écriture au journal), `EN COURS`
- Niveau d'accord : C pour l'opération de données ; le code ne touche aucune base
- Agent et session : Claude (chat claude.ai, 2026-11-30), sans exécution locale
- Branche, PR, dernier commit poussé : `feature/task-012-etape4-reprise` (depuis `main` `8c74fae`)
- Étapes :
  - [x] verrou pris, aucune PR ouverte
  - [ ] `server/lib/referral-backfill.js`, `scripts/reprise-commissions-journal.mjs`
  - [ ] `test/referral-backfill-pg.test.js`, `docs/REPRISE_COMMISSIONS_JOURNAL.md`
  - [ ] PR en brouillon, lecture du contrôle `test`
- Prochaine action exacte : terminer les fichiers ci-dessus, ouvrir la PR en brouillon.
- Modifications locales non poussées : aucune
- Blocage ou décision attendue de l'utilisateur : aucun à ce stade
- Points d'attention pour l'agent entrant : le script réutilise `referralJournal.sync` (aucune logique d'écriture dupliquée) ; il refuse d'écrire si l'interrupteur `referral_journal` est coupé ; jamais exécuté en production.
- Dernière mise à jour (UTC) : 2026-11-30
