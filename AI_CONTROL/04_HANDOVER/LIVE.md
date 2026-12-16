# Relais IKA SÔ — 16/12/2026 — TASK-025

- Dépôt : `bkontao-crypto/Ika-so`.
- Branche d’intégration : `Nouvelle/Conception_de_sponsoring`, PR #316 fusionnée au commit `8a3d84e6b95179ee23fb88794208929a325ee01a`.
- PR #311 à #316 : fusionnées par le propriétaire.
- CI PR #316, run `49699634640` : tests unitaires et intégration PostgreSQL, Docker et Service Worker réussis.
- CI PR #313, run `49692158782` : test, Docker et Service Worker réussis.
- CI PR #314, run `49692353460` : test PostgreSQL, Docker et Service Worker réussis.
- PR #316 ajoute dans `test/p0-security-http.test.js` la couverture HTTP de `GET /staff/payments/reconcile` et `POST /staff/payments/:id/refund` : USER, MODERATOR, ADMIN sans module et ADMIN délégué `payments` refusés ; SUPERADMIN autorisé.
- Contrôle de code : `payments.manage` figure dans `SUPER_ONLY` et `NON_DELEGABLE` ; la délégation `payments` ne confère aucune permission. Aucun défaut d'accès effectif n'est établi.
- Portée de PR #316 limitée aux tests et au suivi ; aucun code métier, permission, migration, donnée persistante, configuration, paiement/remboursement réel, déploiement ou opération Neon/Render/production modifié. Aucun test local revendiqué ; CI confirmée réussie.
- PR #266 reste ouverte vers `main`, hors périmètre.
- Nouvelle lacune identifiée : les quatre routes staff de facturation des notifications n'avaient pas de couverture HTTP dédiée dans `test/p0-security-http.test.js` : vue de facturation, rapprochement de réservation, modification des tarifs et crédit manuel du portefeuille.
- PR #318 ouverte vers `Nouvelle/Conception_de_sponsoring` : https://github.com/bkontao-crypto/Ika-so/pull/318. Run CI push `49703965275` en cours au premier contrôle ; job Service Worker réussi, jobs tests/PostgreSQL et Docker encore en cours. Les résultats ne sont pas encore déclarés.
- Étape en cours sur la branche dédiée `test/task-025-notification-billing-http-2026-12-16`, issue du commit d'intégration `6b3e66377ffdbc6f9ec414fbec4ce2974d5c0336`. Le test ajouté vérifie USER, MODERATOR, ADMIN sans délégation et ADMIN délégué `payments` refusés, SUPERADMIN autorisé, et absence d'appel du service après refus.
- Modifications limitées à `test/p0-security-http.test.js` ; aucun code de production, permission, migration, donnée, configuration ou opération fournisseur modifié. Les tests n'ont pas encore été exécutés localement ; aucun run CI push n'était disponible au premier contrôle.
- Matrice TASK-025 encore incomplète : poursuivre sur les opérations sensibles non encore démontrées. Restauration PostgreSQL en attente d'une base jetable identifiée et d'une autorisation explicite.

## Garde-fous

Un seul agent écrivain par tâche. Aucune fusion par l'agent, aucun déploiement, aucune opération Neon/Render/production, aucun paiement/SMS réel. Aucun travail sur `main`.
