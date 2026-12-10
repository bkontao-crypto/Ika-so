# Relais — 10/12/2026 — TASK-039 / Lot 4 : Commerce & finances

- Décision propriétaire : « Continuez avec lot 4 » ; niveau A, aucune fusion ni aucun déploiement.
- Base de travail : main `f25b01d65a60e5d70f3917f6bc36f4155de09d47` (Lot 2 fusionné).
- Branche active : `feat/task-039-lot4-commerce-finances-2026-12-10`.
- Fiche : `AI_CONTROL/03_TASKS/TASK-039_LOT4_COMMERCE_FINANCES.md`.
- Rapport : `AI_CONTROL/08_REPORTS/TASK-039_LOT4_COMMERCE_FINANCES.md`.
- Périmètre : groupe Commerce & finances unique ; demandes et Trust rangés dans leurs domaines ; migration des préférences locales ; affichage de `legacyOfferCode` dans le catalogue.
- Réalisé : navigation réorganisée dans `public/js/owner/main.js` ; correspondances historiques et compteurs ajoutés dans `public/js/owner/v-economy.js` ; test statique créé dans `test/owner-commerce-navigation.test.js`.
- Préservation : aucune route, permission, garde, API, service métier, règle de prix, commande, table ou donnée modifiée. Le service conserve le champ historique.
- CI : PR #223 en brouillon ; CI push #48438919301 en cours et CI PR #48438993225 en attente au premier contrôle. Recette navigateur/mobile/desktop non exécutée.
- Exclusions : SQL/migrations/données, secrets/dépendances/workflows, Render/Neon/fournisseurs/production, fusion, déploiement et rollback.
- Lot 3 : PR #222 reste séparée, en brouillon et non fusionnée.
- Prochaine action : lire la CI du HEAD final et corriger les éventuels échecs ; aucune fusion ni mise en production.
