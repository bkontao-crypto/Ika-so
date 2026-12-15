# Relais IKA SÔ — 15/12/2026 — TASK-025, paiements et exports

- Dépôt : bkontao-crypto/Ika-so.
- Branche de test : `Nouvelle/Conception_de_sponsoring`, HEAD de référence `2e8b1d0e16b7264f83624b080871d6c4d451f05f` après PR #282, #283 et #284.
- Branche active : `audit/task-025-payout-approval-execution-pg-2026-12-15` (PR #285 à ouvrir).
- Autorisation : EXEC-001 ACTIVE ; tests, corrections réversibles et documentation TASK-025. Fusion réservée au propriétaire.
- PR #266 vers `main` reste ouverte et intacte.

## État des lots précédents
- PR #280 fusionnée ; CI #49444819345 réussie sur PostgreSQL, Docker et Service Worker.
- PR #281 fusionnée par le propriétaire ; CI #49445619164 réussie sur PostgreSQL, Docker et Service Worker.\n- PR #283 fusionnée par le propriétaire ; CI #49448780136 réussie : 1 201 tests, 0 échec, Docker et Service Worker verts. Elle ajoute les tests de propriété des factures, de signature webhook et de dédoublonnage d'événements.
- PR #281 couvrait demandes Premium, étapes de remboursement Premium, décision finale et exports utilisateurs/journal d'activité.
- Les lots comblent des lacunes de couverture HTTP ; aucun contournement d'accès effectif n'a été démontré.

## Lots précédents — gestion des offres et webhooks
- Tests ajoutés dans `test/p0-security-http.test.js` pour :
  - `GET /staff/offers` et `GET /staff/owner/offers` ;
  - `POST /staff/offers/:id` ;
  - `POST /staff/owner/offers` ;
  - `POST /staff/owner/offers/toggle`.
- Matrice : USER, MODERATOR, ADMIN et ADMIN délégué `payments` refusés ; SUPERADMIN autorisé.
- Garde service existante vérifiée dans le code : `payments.manage` pour la lecture, `offres.tarifs` pour création, activation/désactivation et modification du tarif.
- Aucun code de production, migration, permission ou règle métier modifiés.
- PR #282 est fusionnée dans la branche de test ; CI #49447292340 verte.

## Lot actif — cycle de décision d'un retrait
- Nouveau test test/payouts-decisions-pg.test.js : moyen de paiement vérifié, demande à seuil de double validation, refus d'auto-validation, refus ADMIN, deuxième validation par un autre SUPERADMIN, exécution manuelle en mode test, écritures PAYOUT/frais, échec après versement et contre-écriture idempotente.
- Branche dédiée audit/task-025-payout-approval-execution-pg-2026-12-15, créée depuis le HEAD de test 2e8b1d0e16b7264f83624b080871d6c4d451f05f. PR #285 à ouvrir ; CI non encore lancée.
- Aucun code de production, migration, configuration ou paiement réel modifié.

## Suite exacte
Ouvrir la PR #285 en brouillon, suivre les trois jobs CI et corriger tout échec. Puis poursuivre la matrice route→délégation→permission→service→SQL→audit. La preuve de restauration PostgreSQL ne sera préparée que sur une base jetable identifiée et explicitement autorisée. Aucun accès Neon/Render/production.

## Garde-fous
Aucune fusion par l'agent, aucun déploiement, aucune migration réelle, aucun accès/changement Neon/Render/production, aucun secret, aucun paiement/SMS réel, aucun changement de `main`.
