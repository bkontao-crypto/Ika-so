# Carte de relais (à écraser après chaque étape)

Premier fichier à lire pour reprendre une tâche interrompue, même en fin de tâche. L'agent l'écrase (aucun historique ici, 25 lignes au plus), puis commit et push, après chaque étape terminée et avant de lancer la suivante.


- Tâche : TASK-012 étape 1 (portefeuilles, lecture des soldes, sans migration), `RÉALISÉ, NON VÉRIFIÉ` (PR brouillon)
- Niveau d'accord : A
- Agent et session : Claude (chat claude.ai, 2026-11-30), sans exécution locale
- Branche, PR, dernier commit poussé : `feature/task-012-portefeuilles-lecture` (depuis `main` `42ccc93`), PR brouillon ouverte
- Étapes :
  - [x] verrou pris, aucun autre agent actif (0 PR ouverte, dernier commit sur `main` à 12h20 UTC)
  - [x] `server/services/wallets.js`, `server/routes/economy-wallets.js`, montage dans `server/app.js`
  - [x] `test/wallet-lecture-pg.test.js` (écrit, jamais exécuté) et `docs/PORTEFEUILLES.md`
  - [ ] `npm test` local sur PostgreSQL 16 : à lancer, corriger si besoin (colonnes des tables apporteurs, contraintes du journal)
  - [ ] `stamp-sw:check` (aucun fichier de `public/` touché : sans effet attendu)
  - [ ] mettre à jour `ETAT_REPRISE_AGENT.md` et `SUIVI_EXECUTION.md` après les tests, puis sortir la PR du brouillon sur approbation
- Prochaine action exacte : exécuter `npm test` en local sur cette branche et rapporter le résultat ; ne pas fusionner avant.
- Modifications locales non poussées : aucune
- Blocage ou décision attendue de l'utilisateur : exécution des tests en local (Claude Code ou machine du propriétaire) ; approbation de la fusion
- Points d'attention pour l'agent entrant : code écrit sans avoir été lancé ; colonnes de `ika_referral_commissions`, `ika_referral_partners`, `ika_referral_attributions` tirées de `server/services/referral.js` ; le test insère directement en SQL et peut heurter une contrainte non vue ; montants des commissions castés en bigint (hypothèse : entiers).
- Dernière mise à jour (UTC) : 2026-11-30
