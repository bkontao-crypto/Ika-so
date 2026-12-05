# Rapport — TASK-025 / Portefeuille prépayé des notifications

Statut : EN COURS — branche dédiée, PR #164 ouverte ; revue de code complémentaire en cours.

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
- Rapprochement Superadmin des réservations restées en état incertain : liste, vérification du statut fournisseur, décision de débit/libération et audit.
- Activation : le solde couvre le coût cumulé de tous les canaux actifs après la modification.
- Les recharges NOTIFICATION_CREDIT ont un libellé dédié dans l'historique des paiements.

## Fichiers modifiés / ajoutés
- `migrations/123_notification_wallet.sql`
- `scripts/rollback/123_notification_wallet_down.sql`
- `server/services/notification-billing.js`
- `server/lib/notifier.js`
- `server/services/payments.js`
- `server/services/index.js`
- `server/index.js`
- `server/routes/index.js`
- `public/js/owner/v-notification-billing.js` et `public/js/owner/main.js`
- `public/js/pages/account.js`
- `public/sw.js`
- `test/notification-wallet.test.js` : tests du solde, des réservations, des préférences, de l’isolation des canaux et du journal.
- `test/notification-wallet-payment.test.js` : checkout de recharge et crédit uniquement après webhook signé.
- `test/notification-wallet-pg.test.js` : PostgreSQL isolé, réservations concurrentes, débit et rapprochement (envoi confirmé / non effectué).
- `test/staff-routes-guard.test.js`

## API
- Solde : `GET /me/notification-wallet`
- Recharge : `POST /notification-wallet/checkout` avec `amountXof` de 500 à 1 000 000.
- Tarifs : `GET /staff/notification-billing`, puis `PUT /staff/notification-billing/prices/:channel`.
- Crédit manuel exceptionnel : `POST /staff/notification-wallet/:userId/credit`.
- Ces trois routes staff sont SUPERADMIN-only au niveau du service.

## Validation CI
- GitHub Actions réussie sur le HEAD code `92319cdd2f6d4c6843f4c7ac12c7deef53ab2776`.
- `npm ci` : réussi.
- `npm run stamp-sw:check` : réussi.
- `npm test` : **942 réussis, 0 échec**.

## Contrôles restant à faire
- Recette du formulaire de recharge, des interrupteurs et de l’écran Superadmin dans un navigateur.
- Exercice PostgreSQL isolé ajouté à la CI : concurrence des réservations, débit et rapprochement des résultats fournisseur. Le remboursement reste couvert par le test webhook dédié.
- Aucun paiement, envoi réel, accès production, migration réelle, merge ou déploiement n'a été effectué.

PR : https://github.com/bkontao-crypto/Ika-so/pull/164

## Addendum CI et revue — correction PR #164 (04/12/2026)
- Échecs CI initiaux : adresse e-mail de test invalide (`.local`, puis espace dans le nom utilisé comme partie locale) ; fixture de rapprochement qui masquait une réservation déjà traitée au lieu de laisser le service retourner le conflit attendu.
- Corrections : adresse e-mail synthétique normalisée sur `example.test` ; fixture idempotente corrigée.
- Écarts de revue corrigés : conservation des limites anti-doublon si le fournisseur a accepté l'envoi mais que le débit échoue ; conservation/anonymisation des comptes ayant des mouvements de portefeuille ; export du solde, du journal et des réservations ; affichage des instructions de paiement sans URL de redirection.
- Écarts précédemment signalés confirmés dans le code : rapprochement Superadmin des réservations, contrôle du coût cumulé des canaux activés et libellé dédié des recharges dans l'historique. Les 7 fils de revue correspondants ont été résolus.
- CI GitHub Actions du HEAD `56b4bce986b4dd690d30fcbfa802caa186729bf9`, run #3680 : `npm ci` OK, `stamp-sw:check` OK, `npm test` : **945 réussis, 0 échec, 0 ignoré**.
- Aucun paiement ni envoi réel, aucune migration production, aucun accès Render/Neon, aucun merge ni déploiement. Recette navigateur et test PostgreSQL isolé en production restent interdits ; la CI utilise une base jetable.
