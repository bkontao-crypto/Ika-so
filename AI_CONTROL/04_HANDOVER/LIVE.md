# Carte de relais (à écraser après chaque étape)

Premier fichier à lire pour reprendre une tâche interrompue, même en fin de tâche. L'agent l'écrase (aucun historique ici, 25 lignes au plus), puis commit et push, après chaque étape terminée et avant de lancer la suivante.


- Tâche : TASK-012 étape 1 (portefeuilles, lecture des soldes, sans migration), `EN COURS`
- Niveau d'accord : A
- Agent et session : Claude (chat claude.ai, 2026-11-30), sans exécution locale
- Branche, PR, dernier commit poussé : `feature/task-012-portefeuilles-lecture` (depuis `main` `42ccc93`)
- Étapes :
  - [x] verrou pris, aucun autre agent actif (0 PR ouverte, dernier commit sur `main` à 12h20 UTC)
  - [ ] service `server/services/wallets.js` et routes `server/routes/economy-wallets.js`, montage dans `server/app.js`
  - [ ] test `test/wallet-lecture-pg.test.js` et `docs/PORTEFEUILLES.md`
  - [ ] `npm test` local sur PostgreSQL 16 (jamais exécuté à ce stade)
- Prochaine action exacte : terminer les fichiers ci-dessus, ouvrir la PR en brouillon.
- Modifications locales non poussées : aucune
- Blocage ou décision attendue de l'utilisateur : exécution des tests en local (Claude Code ou machine du propriétaire)
- Points d'attention pour l'agent entrant : le code est écrit sans avoir été lancé ; les noms de colonnes de `ika_referral_commissions` et `ika_referral_partners` viennent de `server/services/referral.js`, à confirmer par le test PostgreSQL.
- Dernière mise à jour (UTC) : 2026-11-30
