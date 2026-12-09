# Rapport de livraison — TASK-037 / Lot 2 : file centrale des demandes

- Date : 09/12/2026.
- Base : main `1de5304dece9039fa4f9d5ce210af4b66dfb72ef` (Lot 1 fusionné par le propriétaire).
- Branche : `feat/task-037-lot2-file-demandes-2026-12-09`.
- PR : https://github.com/bkontao-crypto/Ika-so/pull/221 (fusionnée par le propriétaire le 09/12/2026 à 23:12:12 UTC ; commit `f25b01d65a60e5d70f3917f6bc36f4155de09d47`).
- Autorisation : « C'est fait lancer le Lot 2 immédiatement ».
- État : **FUSIONNÉ PAR LE PROPRIÉTAIRE** ; CI push #48393099028 et CI PR #48393114362 réussies sur le HEAD `e5446395333612f6f9a38ed38e4eaa1984e3413d`.
- Portée initiale : Lot 2 uniquement ; les lots 3 à 7 étaient exclus de cette autorisation.

## 1. Réalisé

### File centrale
- L'écran `#/requests` devient « File centrale des demandes ».
- Regroupe les demandes annonceur/agence, les annonces en attente, les demandes de mise à la une et les demandes Premium.
- Les données sont chargées uniquement pour les catégories renvoyées par le résumé serveur `/staff/requests-hub`.
- Tri chronologique des plus anciennes demandes vers les plus récentes.
- Filtres par catégorie, statut ouvert, ancienneté et retard ; recherche textuelle.
- Pagination de 20 dossiers par page.
- Compteurs issus du résumé serveur et avertissement si le total serveur dépasse les résultats effectivement chargés.

### Dossiers et décisions
- Tiroir annonceur : identité, type, statut, description, échanges et pièces lorsque le rôle y est habilité ; actions Approuver, Demander des informations, Refuser.
- Tiroir annonce : informations utiles à la modération, doublons possibles, accès à l'annonce publique ; actions Approuver/Refuser.
- Tiroir mise à la une : annonce, quartier, message, demandeur, durée et décision.
- Tiroir Premium : identité de compte, échéance, message, trois étapes de contrôle et décision.
- Les actions utilisent les endpoints de décision propres à chaque domaine. Aucun endpoint générique d'écriture n'a été ajouté.
- Les étapes de remboursement Premium restent hors de la file centrale.

### Suppression des affichages concurrents
- Retrait des demandes de mise à la une de la vue Annonces.
- Retrait des candidatures en attente de la vue Agences & annonceurs ; l'annuaire reste.
- Retrait du panneau de demandes Premium de Paiements & finances ; les statistiques et attributions restent.
- Libellé de navigation mis à jour.

### Permissions et confidentialité
- Les catégories ne sont appelées que si le résumé serveur les déclare accessibles.
- Ajout d'un contrôle de visibilité des métadonnées des pièces AGENCE : si `trust.agency_badge` manque, la liste ne renvoie pas les pièces et l'interface affiche le motif.
- L'endpoint de lecture du fichier conserve son contrôle de permission existant.
- Les routes de décision, validations métier, protections contre les doubles décisions et journaux restent ceux des services existants.

## 2. Fichiers modifiés

- `public/js/owner/main.js`
- `public/js/owner/v-modules.js`
- `public/js/owner/request-queue.js` (nouveau)
- `public/css/owner.css`
- `server/services/advertiser-applications.js`
- `test/advertiser-applications.test.js`
- `test/request-queue.test.js` (nouveau)
- `test/requests-hub.test.js`
- `test/requests-unified-ui.test.js` (nouveau)
- Fiches et relais AI_CONTROL listés dans la PR.

## 3. Tests

- Premier run #48391477773 : trois échecs d'assertions de test ; ils concernaient l'ordre chronologique attendu et deux assertions statiques trop strictes. Les assertions ont été corrigées.
- Run push #48392053629 sur le HEAD code `35ea8cf0cd0129b5a99613b7ebdb569b06307d62` : réussi ; `npm ci`, `npm run stamp-sw:check`, `npm test` ; **1 063 tests réussis, 0 échec, 0 ignoré**.
- Contrôle complémentaire push #48393099028 sur le HEAD `e5446395333612f6f9a38ed38e4eaa1984e3413d` : réussi.
- Contrôle PR #48393114362 sur le même HEAD : réussi.
- Aucun test navigateur, Android ou production n'a été effectué.

## 4. Limites connues

- Les services sources gardent leurs plafonds de lecture actuels : demandes annonceur (100), mise à la une (100), Premium (200). La modération renvoie actuellement toutes les annonces en attente. La file indique un écart si le total du résumé serveur dépasse le nombre chargé ; la pagination UI ne prétend pas couvrir les lignes au-delà des plafonds.
- Le responsive a reçu des règles CSS adaptatives, mais la recette visuelle sur téléphone/Android et desktop reste à faire.
- Aucun résultat n'est revendiqué sur les données de production.

## 5. Exclusions respectées

Aucun SQL, migration, changement de schéma, modification de données, secret, fournisseur réel, Render, Neon, production, fusion ou déploiement. Aucun développement du Lot 3 ou suivant.

## 6. État de livraison

PR #221 fusionnée par le propriétaire dans `main` le 09/12/2026 à 23:12:12 UTC (commit `f25b01d65a60e5d70f3917f6bc36f4155de09d47`). Les contrôles CI push et PR sur le dernier HEAD de la branche ont réussi. La recette navigateur/Android reste à effectuer ; aucun déploiement ni fonctionnement en production n'est revendiqué.
