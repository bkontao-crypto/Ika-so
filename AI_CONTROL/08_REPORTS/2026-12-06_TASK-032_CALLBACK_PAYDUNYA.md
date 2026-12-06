# Rapport — TASK-032 callback PayDunya

Date : 06 décembre 2026.

- Branche dédiée : `test/task-032-paydunya-payout-callback-http-2026-12-06`, créée depuis `main` `c4415981fd50b4ff789a29b21246b0b3834baae8`.
- PR #198 : ouverte en brouillon, base `main`.
- Fichier de test : `test/payouts-pg.test.js`.
- Scénarios HTTP : signature invalide, token inconnu, statut serveur pending sans écriture financière, indisponibilité fournisseur sans validation abusive.
- Infrastructure : Express réel, requêtes HTTP locales, PostgreSQL isolé, réseau fournisseur simulé.
- HEAD testé par CI : `b0213137a44a2a1d9f68d45c892d8ba401c53849`.
- GitHub Actions run #4360 / ID `47595786529` : succès ; `npm ci`, `npm run stamp-sw:check` et `npm test` réussis.
- Exécution locale : non effectuée ; ne pas confondre code ajouté et test local exécuté.
- La CI devra être contrôlée de nouveau après le commit documentaire de ce rapport et de la fiche.
- Production : aucune intervention ; aucun secret réel ni appel PayDunya réel.
- Retraits : toujours désactivés.
- PR conservée en brouillon ; aucune fusion, aucun déploiement.
