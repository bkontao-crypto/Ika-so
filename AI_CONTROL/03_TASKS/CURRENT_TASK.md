# Tâche en cours — TASK-039 / Lot 4 : Commerce & finances

- Date : 10/12/2026.
- Statut : **CODE ET TEST CIBLÉ POUSSÉS — PR ET CI À FINALISER**.
- Autorisation : « Continuez avec lot 4 » ; niveau A. Aucune fusion ni aucun déploiement.
- Base : `main`, commit `f25b01d65a60e5d70f3917f6bc36f4155de09d47`.
- Branche : `feat/task-039-lot4-commerce-finances-2026-12-10`.
- Fiche : `AI_CONTROL/03_TASKS/TASK-039_LOT4_COMMERCE_FINANCES.md`.
- Rapport : `AI_CONTROL/08_REPORTS/TASK-039_LOT4_COMMERCE_FINANCES.md`.
- Périmètre : groupe de navigation unique Commerce & finances ; file des demandes et écrans Trust rangés dans leurs domaines ; migration des préférences de menu ; affichage des correspondances `legacyOfferCode` du catalogue.
- Fichiers applicatifs : `public/js/owner/main.js`, `public/js/owner/v-economy.js` ; test ajouté `test/owner-commerce-navigation.test.js`.
- Préservation : routes, palette Ctrl+K, gardes, permissions, services, endpoints, prix, commandes historiques et journaux métier inchangés. `ika_commercial_products` reste le catalogue central ; `ika_offers` reste historique.
- Exclusions : SQL/migrations/schéma/données ; secrets/dépendances/workflows ; Render/Neon/fournisseurs/production ; fusion, déploiement et rollback.
- CI : PR à ouvrir puis contrôle du HEAD final ; recette visuelle navigateur/Android/desktop non exécutée.
- Lot 3 : PR #222 toujours indépendante, en brouillon et non fusionnée ; aucun changement de cette PR dans la branche Lot 4.
- Prochaine action : ouvrir la PR brouillon, lire la CI et corriger tout échec avant de remettre le lot au propriétaire.
