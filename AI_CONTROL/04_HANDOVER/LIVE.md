# Carte de relais (à écraser après chaque étape)

Premier fichier à lire pour reprendre une tâche interrompue, même en fin de tâche. L'agent l'écrase (aucun historique ici, 25 lignes au plus), puis commit et push, après chaque étape terminée et avant de lancer la suivante.

- Tâche : TASK-012 étape 4 (reprise des commissions validées sans écriture au journal), `RÉALISÉ, NON VÉRIFIÉ` (PR brouillon)
- Niveau d'accord : C pour l'opération de données ; le code ne touche aucune base
- Agent et session : Claude (chat claude.ai, 2026-11-30), sans exécution locale
- Branche, PR, dernier commit poussé : `feature/task-012-etape4-reprise` (depuis `main` `8c74fae`), PR brouillon
- Étapes :
  - [x] verrou pris, aucune PR ouverte
  - [x] `server/lib/referral-backfill.js`, `scripts/reprise-commissions-journal.mjs`
  - [x] `test/referral-backfill-pg.test.js` (jamais exécuté), `docs/REPRISE_COMMISSIONS_JOURNAL.md`
  - [ ] `npm test` sur PostgreSQL 16 (aucune exécution à ce stade) ; corriger si besoin
  - [ ] fiche de reprise et fiche TASK-012 à mettre à jour après les tests ; verrou à libérer avant la fusion
  - [ ] simulation sur une copie ou une branche Neon, puis écriture en production seulement avec l'accord du propriétaire
- Prochaine action exacte : lancer `npm test` sur cette branche et rapporter le résultat ; ne pas fusionner avant.
- Modifications locales non poussées : aucune
- Blocage ou décision attendue de l'utilisateur : exécution des tests (Claude Code ou machine du propriétaire) ; approbation de la fusion
- Points d'attention pour l'agent entrant : le script réutilise `referralJournal.sync` (aucune logique d'écriture dupliquée) ; il refuse d'écrire si l'interrupteur `referral_journal` est coupé ; jamais exécuté, ni en simulation ni en écriture ; fixtures du test copiées sur `test/referral-journal-pg.test.js` ; l'écriture de reprise est datée du jour de la reprise.
- Dernière mise à jour (UTC) : 2026-11-30
