# Carte de relais

- Statut : TASK-015 étapes 1 et 2 fusionnées (PR n°95 et n°96) ; correctif de test PR n°97 fusionné dans `main` (commit `6478d85c`), workflow n°1262 réussi.
- En cours : étape 3 autorisée par le propriétaire le 01/12/2026 ; branche `feature/task-015-interfaces`.
- Écrans commencés : espace participant `#/transactions`, accès compte, création depuis annonce propre, confirmations, justificatifs privés, historique ; Owner Center « Dossiers de transactions » avec contrôle `trust`.
- Fichiers : `public/js/pages/transactions.js`, `public/js/owner/v-transactions.js`, `public/js/app.js`, `public/js/components/chrome.js`, `public/css/transactions.css`, `public/index.html`, `public/sw.js` ; tests `transactions-ui-contract` et `api-links`.
- Limite agence : accès uniquement au propriétaire/contrepartie et au personnel autorisé ; pas d'accès automatique aux dossiers de tous les agents sans rattachement d'équipe et permission dédiés.
- PR n°98 ouverte en brouillon vers `main` ; les erreurs de syntaxe, de marque, de sitemap et d'analytics détectées par le premier test ont été corrigées ; l'empreinte officielle Service Worker `ika-so-6c33a4da75` est appliquée après correction. Nouvelle CI complète et recette visuelle en attente.
- Commission : PENDING, taux/montant NULL, `due=false`, `payable=false` ; aucune écriture financière.
- Interdictions : ne pas exécuter la migration 112 sur une base réelle, ne pas toucher Neon/Render/production, ne pas fusionner, ne pas déployer, ne pas activer les retraits, ne créer aucune commission.
