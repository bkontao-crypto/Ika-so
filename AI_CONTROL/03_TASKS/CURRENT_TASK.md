# Tâche en cours

- Statut : TASK-015 étape 3 — CODE FUSIONNÉE PAR LE PROPRIÉTAIRE ; validation fonctionnelle et recette navigateur encore à faire.
- Étapes antérieures : étape 1 (PR n°95), étape 2 (PR n°96) et correctif de test (PR n°97) fusionnés.
- Étape 3 : PR n°98 fusionnée par le propriétaire le 01/12/2026 à 18:38 UTC ; commit de fusion sur `main` : `3d4a2ffb5b3f84d812ae42dba618f1875887b497`.
- CI PR n°98 : workflow n°1338 réussi, `npm ci`, `stamp-sw:check` et `npm test` terminés avec succès. CI post-fusion sur `main` : workflow n°1339 en cours au dernier contrôle ; résultat final à consigner.
- Périmètre intégré : espace participant `#/transactions`, déclaration depuis annonce propre, liste/détail, confirmations, dépôt/téléchargement de justificatifs privés et historique ; Owner Center « Dossiers de transactions » avec contrôle serveur `trust.proof_review`.
- Fichiers principaux : `public/js/pages/transactions.js`, `public/js/owner/v-transactions.js`, navigation `public/js/app.js` / `public/js/components/chrome.js`, style `public/css/transactions.css`, précache et empreinte `public/sw.js`.
- Tests ajoutés : `test/transactions-ui-contract.test.js` ; `test/api-links.test.js` étendu aux routeurs participant et staff.
- Accès agence : limité aux dossiers auxquels le compte connecté participe directement ; aucun accès global aux dossiers de tous les agents sans rattachement d'équipe et permission serveur dédiés.
- Limites : la création exige l'identifiant IKA SÔ de la contrepartie ; aucun annuaire/recherche de comptes n'est exposé. Aucune contrainte anti-doublon explicite n'a été identifiée dans le schéma/service actuels. Ces évolutions exigent un cadrage et une autorisation distincts.
- Garde-fou juridique : commission toujours PENDING, taux/montant NULL, due/payable false ; aucun calcul, dette, journal financier, paiement ou retrait.
- Migration 112 non exécutée sur base réelle. Aucun déploiement Render/production effectué par cette étape.
- Prochaine action : attendre le workflow post-fusion n°1339, puis réaliser la recette navigateur responsive et clair/sombre avec comptes/données de test ; ne pas déclarer TASK-015 étape 3 validée avant preuve.
