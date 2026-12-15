# Relais IKA SÔ — 15/12/2026 — TASK-025, paiements et exports

- Dépôt : bkontao-crypto/Ika-so.
- Branche de test : `Nouvelle/Conception_de_sponsoring`, HEAD de référence `ab780cdfbf232a4ee9390f60240d5bbddc7b9811` après PR #282 et #283.
- Branche active : `audit/task-025-payment-mismatch-partial-refund-2026-12-15` (PR #284).
- Autorisation : EXEC-001 ACTIVE ; tests, corrections réversibles et documentation TASK-025. Fusion réservée au propriétaire.
- PR #266 vers `main` reste ouverte et intacte.

## État des lots précédents
- PR #280 fusionnée ; CI #49444819345 réussie sur PostgreSQL, Docker et Service Worker.
- PR #281 fusionnée par le propriétaire ; CI #49445619164 réussie sur PostgreSQL, Docker et Service Worker.\n- PR #283 fusionnée par le propriétaire ; CI #49448780136 réussie : 1 201 tests, 0 échec, Docker et Service Worker verts. Elle ajoute les tests de propriété des factures, de signature webhook et de dédoublonnage d'événements.
- PR #281 couvrait demandes Premium, étapes de remboursement Premium, décision finale et exports utilisateurs/journal d'activité.
- Les lots comblent des lacunes de couverture HTTP ; aucun contournement d'accès effectif n'a été démontré.

## Lot précédent — gestion des offres
- Tests ajoutés dans `test/p0-security-http.test.js` pour :
  - `GET /staff/offers` et `GET /staff/owner/offers` ;
  - `POST /staff/offers/:id` ;
  - `POST /staff/owner/offers` ;
  - `POST /staff/owner/offers/toggle`.
- Matrice : USER, MODERATOR, ADMIN et ADMIN délégué `payments` refusés ; SUPERADMIN autorisé.
- Garde service existante vérifiée dans le code : `payments.manage` pour la lecture, `offres.tarifs` pour création, activation/désactivation et modification du tarif.
- Aucun code de production, migration, permission ou règle métier modifiés.
- PR #282 est fusionnée dans la branche de test ; CI #49447292340 verte.

## Suite exacte
Contrôler la CI du lot tarifs, corriger tout échec, puis poursuivre la matrice route→délégation→permission→service→SQL→audit. La preuve de restauration PostgreSQL ne sera préparée que sur une base jetable identifiée et autorisée. Aucun accès Neon/Render/production.

## Garde-fous
Aucune fusion par l'agent, aucun déploiement, aucune migration réelle, aucun accès/changement Neon/Render/production, aucun secret, aucun paiement/SMS réel, aucun changement de `main`.
