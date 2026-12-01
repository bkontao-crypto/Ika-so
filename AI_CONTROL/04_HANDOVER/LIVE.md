# Carte de relais

- Statut : TASK-015 étapes 1 et 2 fusionnées (PR n°95 et n°96) ; correctif de test PR n°97 fusionné (commit `6478d85c`). Étape 3 fusionnée par le propriétaire via PR n°98 le 01/12/2026 à 18:38 UTC ; commit `3d4a2ffb5b3f84d812ae42dba618f1875887b497` sur `main`.
- CI PR n°98 : workflow n°1338 réussi. CI post-fusion sur `main` : workflow n°1339 réussi ; `npm ci`, `stamp-sw:check` et `npm test` terminés avec succès.
- Étape 3 intégrée : espace participant `#/transactions` (création depuis annonce du compte, liste/détail, confirmations, justificatifs privés, historique) ; Owner Center « Dossiers de transactions » sous permission serveur `trust.proof_review`.
- Fichiers principaux : `public/js/pages/transactions.js`, `public/js/owner/v-transactions.js`, `public/js/app.js`, `public/js/components/chrome.js`, `public/css/transactions.css`, `public/index.html`, `public/sw.js`. Tests : `test/transactions-ui-contract.test.js` et extension de `test/api-links.test.js`.
- Limite agence : accès limité au propriétaire/contrepartie et au personnel autorisé ; aucun accès automatique aux dossiers de tous les agents sans rattachement d'équipe et permission serveur dédiés.
- Limites à traiter séparément : création exige l'identifiant IKA SÔ de la contrepartie ; pas d'annuaire/recherche de comptes dans l'API actuelle ; pas de contrainte anti-doublon explicite identifiée.
- Commission : PENDING, taux/montant NULL, `due=false`, `payable=false` ; aucune écriture financière, aucun paiement ni retrait.
- Migration 112 : préparée et fusionnée dans le code, mais non exécutée sur une base réelle. Aucun changement Neon/Render/production ni déploiement déclenché par cette étape.
- Recette visuelle navigateur (ordinateur/mobile, clair/sombre, parcours participant et Owner Center) encore à effectuer. Étape 3 : code fusionné et CI réussie, validation fonctionnelle complète non acquise.
- Prochaine étape : préparer la recette navigateur avec comptes et données de test dédiés ; ne pas déclarer la tâche validée avant cette recette.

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
