# Tâche en cours

- Statut : TASK-015 étape 3 — CODE FUSIONNÉE PAR LE PROPRIÉTAIRE ; CI post-fusion réussie ; validation fonctionnelle et recette navigateur encore à faire.
- Étapes antérieures : étape 1 (PR n°95), étape 2 (PR n°96) et correctif de test (PR n°97) fusionnés.
- Étape 3 : PR n°98 fusionnée par le propriétaire le 01/12/2026 à 18:38 UTC ; commit de fusion sur `main` : `3d4a2ffb5b3f84d812ae42dba618f1875887b497`.
- CI PR n°98 : workflow n°1338 réussi. CI post-fusion sur `main` : workflow n°1339 réussi ; `npm ci`, `stamp-sw:check` et `npm test` terminés avec succès.
- Périmètre intégré : espace participant `#/transactions`, déclaration depuis annonce propre, liste/détail, confirmations, dépôt/téléchargement de justificatifs privés et historique ; Owner Center « Dossiers de transactions » avec contrôle serveur `trust.proof_review`.
- Fichiers principaux : `public/js/pages/transactions.js`, `public/js/owner/v-transactions.js`, navigation `public/js/app.js` / `public/js/components/chrome.js`, style `public/css/transactions.css`, précache et empreinte `public/sw.js`.
- Tests ajoutés : `test/transactions-ui-contract.test.js` ; `test/api-links.test.js` étendu aux routeurs participant et staff.
- Accès agence : limité aux dossiers auxquels le compte connecté participe directement ; aucun accès global aux dossiers de tous les agents sans rattachement d'équipe et permission serveur dédiés.
- Limites : la création exige l'identifiant IKA SÔ de la contrepartie ; aucun annuaire/recherche de comptes n'est exposé. Aucune contrainte anti-doublon explicite n'a été identifiée dans le schéma/service actuels. Ces évolutions exigent un cadrage et une autorisation distincts.
- Garde-fou juridique : commission toujours PENDING, taux/montant NULL, due/payable false ; aucun calcul, dette, journal financier, paiement ou retrait.
- Migration 112 non exécutée sur base réelle. Aucun déploiement Render/production effectué par cette étape.
- Prochaine action : réaliser la recette navigateur responsive et clair/sombre avec comptes/données de test ; ne pas déclarer TASK-015 étape 3 validée avant preuve.

## Recette automatisée isolée TASK-015 — 01/12/2026
- Environnement : GitHub Actions, service PostgreSQL 16 temporaire (DATABASE_URL_TEST) ; le test test/transactions-pg.test.js crée une base dédiée au processus, exécute les migrations uniquement dans cette base, puis la supprime dans son bloc de nettoyage.
- Résultat : workflow #1351 (push) et workflow #1352 (pull_request) réussis ; npm ci, npm run stamp-sw:check et npm test réussis. Rapport TAP : 822 réussites, 0 échec, 0 test ignoré.
- Sous-test TASK-015 : « création, confirmations, preuve privée, validation staff et commission bloquée » réussi (test #784).
- Contrôles négatifs ajoutés : utilisateur ordinaire refusé sur les routes staff (403) ; annonce appartenant à un tiers refusée (403) ; type incohérent et montant nul refusés (400) ; fichier texte refusé ; après validation, confirmation et ajout de justificatif refusés côté serveur.
- Contrôles positifs : création du dossier, deux confirmations, dépôt et téléchargement PDF par une partie, accès extérieur au justificatif refusé, validation staff avec référence contractuelle, historique conservé.
- Garde-fou financier : commission PENDING, taux/montant NULL, due/payable false ; nombre d'écritures de ika_financial_entries inchangé.
- Revue statique interface : route participant déclarée dans app.js, feuille CSS chargée par index.html, point de rupture responsive à 700 px, grilles repliées sur mobile, entrée Owner Center présente et rattachée au module trust. Ceci n'est pas une recette visuelle rendue.
- Limite de vérification : aucun navigateur graphique/Playwright n'est disponible dans cet environnement de travail ; l'affichage réel ordinateur/mobile et le thème sombre ne sont donc pas certifiés. Recette visuelle à effectuer séparément avant clôture de TASK-015.
- Sécurité environnement : aucune connexion à Render/Neon de production, aucun déploiement, aucune migration sur base réelle, aucune donnée réelle utilisée.
- PR de renforcement des tests : PR #100 (tests + synchronisation de suivi), en attente de revue/fusion par le propriétaire.
