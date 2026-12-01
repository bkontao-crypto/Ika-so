# Carte de relais

- Statut : TASK-015 étapes 1 et 2 fusionnées (PR n°95 et n°96) ; correctif de test PR n°97 fusionné (commit `6478d85c`). Étape 3 fusionnée par le propriétaire via PR n°98 le 01/12/2026 à 18:38 UTC ; commit `3d4a2ffb5b3f84d812ae42dba618f1875887b497` sur `main`.
- CI PR n°98 : workflow n°1338 réussi, y compris `stamp-sw:check` et `npm test`. CI post-fusion sur `main` : workflow n°1339 encore en cours au dernier contrôle ; ne pas annoncer sa réussite avant résultat final.
- Étape 3 intégrée : espace participant `#/transactions` (création depuis annonce du compte, liste/détail, confirmations, justificatifs privés, historique) ; Owner Center « Dossiers de transactions » sous permission serveur `trust.proof_review`.
- Fichiers principaux : `public/js/pages/transactions.js`, `public/js/owner/v-transactions.js`, `public/js/app.js`, `public/js/components/chrome.js`, `public/css/transactions.css`, `public/index.html`, `public/sw.js`. Tests : `test/transactions-ui-contract.test.js` et extension de `test/api-links.test.js`.
- Limite agence : accès limité au propriétaire/contrepartie et au personnel autorisé ; aucun accès automatique aux dossiers de tous les agents sans rattachement d'équipe et permission serveur dédiés.
- Limites à traiter séparément : création exige l'identifiant IKA SÔ de la contrepartie ; pas d'annuaire/recherche de comptes dans l'API actuelle ; pas de contrainte anti-doublon explicite identifiée.
- Commission : PENDING, taux/montant NULL, `due=false`, `payable=false` ; aucune écriture financière, aucun paiement ni retrait.
- Migration 112 : préparée et fusionnée dans le code, mais non exécutée sur une base réelle. Ne pas toucher Neon/Render/production et ne pas déclencher de déploiement sans accord de niveau requis.
- Recette visuelle navigateur (ordinateur/mobile, clair/sombre, parcours participant et Owner Center) encore à effectuer. Étape 3 : code fusionné, validation fonctionnelle complète non acquise.
- Prochaine étape : attendre le résultat du workflow n°1339, puis préparer la recette navigateur avec comptes et données de test dédiés ; ne pas déclarer la tâche validée avant cette recette.
