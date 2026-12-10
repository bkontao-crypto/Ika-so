# Tâche courante — réconciliation du suivi IKA SÔ

- Date : 10/12/2026.
- Dépôt : `bkontao-crypto/Ika-so`.
- Base actuelle à intégrer : `main` au commit `1be86871c10f55ae66ff6fe24f6451d1644c5ed4`.
- Mission : réconcilier les documents de suivi existants dans une seule PR documentaire, sans créer de nouveau registre ni toucher au code applicatif.
- Branche : `docs/reconcile-project-followups-2026-12-10`.
- PR documentaire : [#232](https://github.com/bkontao-crypto/Ika-so/pull/232), ouverte et non fusionnée.
- Portée : 14 fichiers de suivi existants ; aucun nouveau dossier ni registre parallèle.
- CI ancienne tête #232 (`de56ce6ac69c9a3c4898b9f5cff9564fb89bc64a`, run #4934) : échec à `npm run stamp-sw:check`, `npm test` ignoré. Correction du Service Worker intégrée à `main` par la PR #235 ; CI push #4949 sur `1be86871c10f55ae66ff6fe24f6451d1644c5ed4` réussie, 1 095/1 095 tests.
- Après synchronisation, la CI propre à la nouvelle tête de #232 doit être exécutée et vérifiée ; le succès de `main` ne vaut pas validation de la PR.
- Garde-fous : aucune modification applicative, aucune donnée, aucune migration, aucun accès/changement Render/Neon/production, aucun déploiement ; fusion réservée à un accord distinct du propriétaire.
- Tests visuels/mobile reportés à la demande du propriétaire.
- Après cette PR : reprendre en priorité TASK-025, matrice d'accès staff et couverture HTTP par rôle ; préserver l'ordre des risques sensibles (pièces privées, sanctions, rôles, paiements, exports).
