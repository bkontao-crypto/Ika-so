# Relais IKA SÔ — 15/12/2026 — TASK-025, paiements et retraits

- Dépôt : bkontao-crypto/Ika-so.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, HEAD de référence `2e8b1d0e16b7264f83624b080871d6c4d451f05f` après PR #282, #283 et #284.
- Branche active : `audit/task-025-payout-approval-execution-pg-2026-12-15` ; PR #285 à ouvrir.
- Autorisation : EXEC-001 ACTIVE ; tests réversibles et documentation TASK-025. Fusion réservée au propriétaire.
- PR #266 vers `main` reste ouverte et intacte.

## Lots validés
- PR #281 : CI #49445619164 verte sur PostgreSQL, Docker et Service Worker.
- PR #282 : CI #49447292340 verte.
- PR #283 : CI #49448780136 verte ; 1 201 tests, 0 échec.
- PR #284 : fusionnée par le propriétaire ; CI #49450601190 verte sur les trois jobs. Tests de montant incohérent et remboursement partiel.
- Ces lots ajoutent de la couverture ; aucun défaut d'accès effectif n'est déclaré.

## Lot actif — cycle de décision d'un retrait
- Test ajouté : `test/payouts-decisions-pg.test.js`.
- Parcours couvert : vérification du moyen de paiement ; première validation ; seconde validation obligatoire au seuil inclus par un autre SUPERADMIN ; refus d'auto-validation et d'ADMIN ; exécution manuelle en mode « fake » ; écritures PAYOUT/frais ; échec après paiement avec contre-écriture liée ; rejeu sans doublon.
- Modifications limitées aux tests et au suivi. Aucun code de production, migration, règle métier, permission, configuration ou paiement réel modifié.
- Branche créée depuis le HEAD de test `2e8b1d0e16b7264f83624b080871d6c4d451f05f`. PR #285 à ouvrir ; CI non encore lancée.

## Suite exacte
Ouvrir la PR #285 en brouillon, suivre les trois jobs CI et corriger tout échec. Puis poursuivre la matrice route→délégation→permission→service→SQL→audit. La preuve de restauration PostgreSQL ne sera préparée que sur une base jetable identifiée et explicitement autorisée. Aucun accès Neon/Render/production.

## Garde-fous
Aucune fusion par l'agent, aucun déploiement, aucune migration réelle, aucun accès/changement Neon/Render/production, aucun secret, aucun paiement/SMS réel, aucun changement de `main`.
