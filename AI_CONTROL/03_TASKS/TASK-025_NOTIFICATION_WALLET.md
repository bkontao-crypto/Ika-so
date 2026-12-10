# TASK-025 — Portefeuille prépayé des notifications

Date : 04/12/2026
Branche : `feat/task-025-notification-wallet-prepaid-2026-12-04`
PR #164 prête pour revue : https://github.com/bkontao-crypto/Ika-so/pull/164
Base : `main`

## Décision métier du propriétaire
- Les notifications externes sont facturées à chaque envoi confirmé par le fournisseur.
- L'utilisateur dispose d'un portefeuille prépayé en FCFA (XOF).
- Les prix EMAIL, SMS et WHATSAPP sont configurés individuellement par le Superadmin.
- Les prix sont initialement à zéro et les canaux désactivés.
- Les notifications internes et les alertes essentielles de sécurité restent gratuites.
- Aucun envoi payant ne part si le tarif est inactif ou si le solde disponible est insuffisant.

## Implémentation sur la branche
- Migration additive 123 : portefeuille, tarifs, réservations, journal financier append-only et extension du type de paiement.
- Réservation atomique du montant avant chaque envoi externe ; débit après succès fournisseur ; libération après échec ou réponse « skipped ».
- Réservation conservée si l'envoi a réussi mais que le débit DB échoue, afin de ne pas libérer un montant potentiellement dû.
- Échec d'un canal isolé : il ne bloque pas les autres canaux.
- Activation d'une préférence refusée si aucun tarif actif ou crédit suffisant ; la désactivation reste toujours possible.
- Recharge de 500 à 1 000 000 FCFA via le fournisseur déjà configuré ; le crédit n'est inscrit qu'après webhook signé et vérification du montant.
- Remboursement d'une recharge refusé automatiquement si une partie des crédits a déjà été consommée ou réservée.
- API personnelle pour le solde et l'historique ; API Superadmin pour les prix et les crédits manuels d'assistance.
- Écran Profil : solde, prix des canaux, derniers mouvements et formulaire de recharge.
- Les journaux ne recopient pas le texte privé ni les messages bruts d'erreur du fournisseur.

## Routes ajoutées
- `GET /me/notification-wallet`
- `POST /notification-wallet/checkout`
- `GET /staff/notification-billing` (SUPERADMIN)
- `PUT /staff/notification-billing/prices/:channel` (SUPERADMIN)
- `POST /staff/notification-wallet/:userId/credit` (SUPERADMIN)

## Tests
- `test/notification-wallet.test.js` : solde insuffisant, débit après succès, libération après échec, activation payante, désactivation sans crédit, isolation des canaux, coût cumulé et vérification de la migration.\n- `test/notification-wallet-payment.test.js` : checkout et crédit du portefeuille uniquement après webhook signé.
- `test/staff-routes-guard.test.js` : inventaire actualisé à 219 endpoints staff runtime / 218 déclarations statiques, 119 gardes explicites et 99 gardes déléguées au service.
- CI GitHub Actions réussie sur le HEAD code `92319cdd2f6d4c6843f4c7ac12c7deef53ab2776` : `npm ci` OK, `stamp-sw:check` OK, `npm test` : **942 réussis, 0 échec**. Les commits documentaires postérieurs ne changent pas le code. PR #164 prête pour revue.
- Recette navigateur et test PostgreSQL réel isolé à compléter si la CI ne les couvre pas.

## Sécurité et limites
- Aucune migration exécutée sur Render/Neon/production.
- Aucun envoi SMS, e-mail ou WhatsApp réel.
- Aucun paiement réel.
- Aucun merge dans `main`, aucun déploiement.
- Écran Superadmin « Facturation des notifications » ajouté dans le groupe Gestion économique : tarifs, interrupteurs par canal, dépenses et réservations à rapprocher. La recette navigateur reste à faire.
- Les réservations qui restent en état incertain après une panne DB ne sont jamais libérées automatiquement : elles apparaissent dans l'écran Superadmin et doivent être rapprochées après vérification du fournisseur. Chaque décision est motivée et auditée.
- Le contrôle du solde à l'activation porte sur l'ensemble des canaux actifs après la modification.
- Les recharges NOTIFICATION_CREDIT ont un libellé distinct dans l'historique des paiements.
- Test d'intégration PostgreSQL isolé ajouté pour la concurrence des réservations et les deux issues de rapprochement.

## Addendum CI et revue — correction PR #164 (04/12/2026)
- Échecs CI initiaux : adresse e-mail de test invalide (`.local`, puis espace dans le nom utilisé comme partie locale) ; fixture de rapprochement qui masquait une réservation déjà traitée au lieu de laisser le service retourner le conflit attendu.
- Corrections : adresse e-mail synthétique normalisée sur `example.test` ; fixture idempotente corrigée.
- Écarts de revue corrigés : conservation des limites anti-doublon si le fournisseur a accepté l'envoi mais que le débit échoue ; conservation/anonymisation des comptes ayant des mouvements de portefeuille ; export du solde, du journal et des réservations ; affichage des instructions de paiement sans URL de redirection.
- Écarts précédemment signalés confirmés dans le code : rapprochement Superadmin des réservations, contrôle du coût cumulé des canaux activés et libellé dédié des recharges dans l'historique. Les 7 fils de revue correspondants ont été résolus.
- CI GitHub Actions du HEAD `56b4bce986b4dd690d30fcbfa802caa186729bf9`, run #3680 : `npm ci` OK, `stamp-sw:check` OK, `npm test` : **945 réussis, 0 échec, 0 ignoré**.
- Aucun paiement ni envoi réel, aucune migration production, aucun accès Render/Neon, aucun merge ni déploiement. Recette navigateur et test PostgreSQL isolé en production restent interdits ; la CI utilise une base jetable.


## Addendum de réconciliation — 10/12/2026 : livraison effective du portefeuille

- La PR #164 a été fermée sans fusion et remplacée par la PR #178, qui réunit le portefeuille prépayé et l'isolation des canaux sur une branche propre depuis `main`.
- PR #178 fusionnée le 05/12/2026 à 17:28:41 UTC ; commit de fusion `c5dfad4879b529e790aab0235bcf47593af9f1f8`.
- CI post-fusion push : runs #3899 et #3900 réussis.
- La livraison intégrée couvre le portefeuille XOF, les tarifs EMAIL/SMS/WHATSAPP, réservations et débits après succès fournisseur, libération après échec, rapprochement des réservations incertaines, recharges créditées après webhook signé, et isolation des erreurs entre canaux.
- La migration additive 123 est présente dans le dépôt mais **n'a pas été appliquée sur une base réelle**. Aucun paiement ni envoi externe réel, aucune modification Render/Neon/production et aucun déploiement ne sont revendiqués.
- La recette navigateur de l'écran Superadmin reste à effectuer ; elle est reportée avec les autres tests visuels à la demande du propriétaire.
- La PR #164 ne doit plus être présentée comme la PR active ou la livraison en attente ; la référence de fusion est la PR #178.
