# Relais IKA SÔ — 16/12/2026 — TASK-025

- Dépôt : `bkontao-crypto/Ika-so`.
- Branche d’intégration : `Nouvelle/Conception_de_sponsoring`, base du lot actuel `c9fc12fd18fcb50cf0a0617be6a40d0b206ce53a`, fusion de PR #315.
- PR #311 à #315 : fusionnées par le propriétaire.
- CI PR #313, run `49692158782` : test, Docker et Service Worker réussis.
- CI PR #314, run `49692353460` : test PostgreSQL, Docker et Service Worker réussis.
- Nouveau test HTTP ajouté dans `test/p0-security-http.test.js` pour `GET /staff/payments/reconcile` et `POST /staff/payments/:id/refund` : USER, MODERATOR, ADMIN sans module et ADMIN délégué `payments` refusés ; SUPERADMIN autorisé.
- Contrôle de code : `payments.manage` figure dans `SUPER_ONLY` et `NON_DELEGABLE` ; la délégation `payments` ne confère aucune permission. Aucun défaut d'accès effectif n'est établi.
- Commit du test : `c5eb50aab62130d553ef190120d59406829fb154`. Test non exécuté localement ; CI à contrôler après ouverture de PR.
- Portée limitée aux tests et au suivi ; aucun code métier, permission, migration, donnée persistante, configuration, paiement réel, déploiement ou opération Neon/Render/production modifié.
- PR #266 reste ouverte vers `main`, hors périmètre.
- Matrice TASK-025 encore incomplète : continuer sur les opérations sensibles non encore démontrées. Restauration PostgreSQL en attente d'une base jetable identifiée et d'une autorisation explicite.

## Garde-fous

Un seul agent écrivain par tâche. Aucune fusion par l'agent, aucun déploiement, aucune opération Neon/Render/production, aucun paiement/SMS réel. Aucun travail sur `main`.
