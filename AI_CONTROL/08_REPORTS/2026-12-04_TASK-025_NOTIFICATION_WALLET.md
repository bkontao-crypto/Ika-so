# Rapport — TASK-025 / Portefeuille prépayé des notifications

Statut : EN COURS — branche dédiée et PR brouillon ouvertes.

## Résultat
Le socle serveur et la recharge par le fournisseur de paiement existant ont été ajoutés sur la branche dédiée. Les notifications EMAIL, SMS et WHATSAPP sont facturables par canal. Le tarif est défini par le Superadmin ; le portefeuille est en FCFA.

## Protections
- Tarifs à zéro et désactivés par défaut.
- Réservation atomique avant l'envoi.
- Débit uniquement après succès fournisseur.
- Libération de la réservation après échec.
- Solde protégé contre les envois concurrents.
- Journal des mouvements append-only.
- Crédit de recharge uniquement au webhook signé et au montant exact.
- Remboursement automatique refusé si les crédits ont été utilisés.
- Notifications internes et alertes essentielles de sécurité non facturées.
- Les canaux sont isolés : une panne e-mail n'empêche pas un SMS de partir.

## Fichiers modifiés / ajoutés
- `migrations/123_notification_wallet.sql`
- `scripts/rollback/123_notification_wallet_down.sql`
- `server/services/notification-billing.js`
- `server/lib/notifier.js`
- `server/services/payments.js`
- `server/services/index.js`
- `server/index.js`
- `server/routes/index.js`\n- `public/js/owner/v-notification-billing.js` et `public/js/owner/main.js`
- `public/js/pages/account.js`
- `public/sw.js`
- `test/notification-wallet.test.js` : tests du solde, des réservations, des préférences, de l’isolation des canaux et du journal.\n- `test/notification-wallet-payment.test.js` : checkout de recharge et crédit uniquement après webhook signé.
- `public/js/owner/v-notification-billing.js` et `public/js/owner/main.js` : écran Superadmin de gestion des tarifs et des crédits exceptionnels.
- `test/staff-routes-guard.test.js`

## API
- Solde : `GET /me/notification-wallet`
- Recharge : `POST /notification-wallet/checkout` avec `amountXof` de 500 à 1 000 000.
- Tarifs : `GET /staff/notification-billing`, puis `PUT /staff/notification-billing/prices/:channel`.
- Crédit manuel exceptionnel : `POST /staff/notification-wallet/:userId/credit`.
- Ces trois routes staff sont SUPERADMIN-only au niveau du service.

## Contrôles en attente
- Résultat final de GitHub Actions sur le HEAD courant.
- Vérification effective du cache PWA via `stamp-sw:check`.
- Recette du formulaire de recharge et des préférences dans un navigateur.
- Exercice PostgreSQL isolé de concurrence et de remboursement.
- Recette navigateur de l’écran Superadmin et du formulaire de recharge.
- Aucun paiement, envoi réel, accès production, migration réelle, merge ou déploiement n'a été effectué.

PR : https://github.com/bkontao-crypto/Ika-so/pull/164
