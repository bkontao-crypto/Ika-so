# TASK-039 — Lot 4 : navigation Commerce & finances et compatibilité des catalogues

- Date : 10/12/2026.
- Autorisation exacte du propriétaire : « Continuez avec lot 4 ».
- Niveau : A — branche dédiée, modifications applicatives réversibles, tests, suivi CI et PR brouillon ; aucune fusion ni mise en production.
- Base : `main`, commit `f25b01d65a60e5d70f3917f6bc36f4155de09d47` (Lot 2 fusionné).
- Branche : `feat/task-039-lot4-commerce-finances-2026-12-10`.
- Statut actuel au 10/12/2026 : PR #223 fusionnée ; CI post-fusion réussie. Voir l'addendum.
- Dépendance documentaire : TASK-035, §3.1 et §4.7. La PR #222 du Lot 3 a également été fusionnée ; le Lot 4 est limité aux fichiers de navigation et de catalogue sur la base `main`.

## 1. Objectif

Rendre le domaine économique lisible dans le Owner Control Center sans fusionner les responsabilités métier, les services, les tables ou les permissions. Préserver les correspondances avec le catalogue historique et les commandes existantes.

## 2. Périmètre autorisé

1. Remplacer les groupes concurrents « Paiements & Premium » et « Gestion économique » par un seul groupe « Commerce & finances ».
2. Ranger la file centrale des demandes dans « Demandes & modération » et les écrans Confiance/Badge Étoile dans « Confiance & vérifications », sans changer leurs routes, leurs API ni leurs permissions.
3. Regrouper dans « Commerce & finances » les entrées monétisation, catalogue, formules agences, commandes, paiements, abonnements, Premium, réglages de paiement, apporteurs, journal, répartition, portefeuilles, retraits et facturation des notifications.
4. Migrer les anciennes préférences locales de groupes de navigation vers le nouveau nom sans perdre les autres préférences.
5. Rendre visible dans le catalogue la valeur `legacyOfferCode` (`legacy_offer_code`) et compter les produits liés/non liés au référentiel historique `ika_offers`.
6. Conserver `ika_commercial_products` comme catalogue commercial central et `ika_offers` comme référentiel historique de compatibilité. Ne pas réécrire les commandes ni les prix historiques.
7. Ajouter des tests statiques ciblés et mettre à jour les documents de suivi existants.

## 3. Contrats et invariants

- Les identifiants de routes restent inchangés ; la navigation et la palette Ctrl+K utilisent les destinations existantes.
- `allowed()`, `MODULE_OF`, les gardes serveur, les endpoints et les services métier ne sont pas élargis.
- Les permissions économiques, confirmations d'activation, journaux d'audit et prix lus côté serveur restent inchangés.
- Le champ historique est en lecture seule dans cette interface ; l'édition d'un produit ne doit pas écraser `legacy_offer_code`.
- Aucune fusion des tables `ika_commercial_products` et `ika_offers`, aucun alias de prix supposé, aucune migration de données.

## 4. Exclusions

Aucun SQL, migration, schéma, donnée, secret, dépendance, workflow, Dockerfile, Render, Neon, fournisseur réel, production, fusion, déploiement ou rollback. Aucun changement des règles de prix, des règles Premium, des paiements, des remboursements ou des commissions.

## 5. Critères d'acceptation

- Un seul groupe « Commerce & finances » est présent ; les anciens groupes ont disparu.
- Les routes économiques attendues sont toutes accessibles depuis ce groupe ; la file des demandes et les écrans Trust restent dans leurs domaines.
- Les préférences de navigation enregistrées sous les anciens noms sont reprises sans erreur.
- Le catalogue montre le code historique ou « Non associé », ainsi que le nombre de correspondances.
- Le service continue de retourner `legacyOfferCode` et la mise à jour d'un produit conserve le champ historique.
- Les tests ciblés et la CI complète sont réussis sur le HEAD final de la PR.

## 6. État initial

- Le menu séparait les écrans en deux groupes économiques et plaçait la file centrale dans Paiements & Premium.
- Le service `monetization` exposait déjà `legacyOfferCode`, mais la table du catalogue ne l'affichait pas.
- La mise à jour actuelle de `ika_commercial_products` ne modifie pas `legacy_offer_code` ; cette propriété doit être préservée.

## 7. État d'exécution

- Modifications applicatives réalisées sur la branche dédiée : `public/js/owner/main.js`, `public/js/owner/v-economy.js`.
- Test ciblé ajouté : `test/owner-commerce-navigation.test.js`.
- PR : https://github.com/bkontao-crypto/Ika-so/pull/223 (fusionnée le 10/12/2026 à 00:38:27 UTC).
- CI post-fusion : runs #4705 et #4706 réussis sur le commit de fusion.
- Recette visuelle navigateur/Android/desktop : non exécutée.
- Production : non consultée et non modifiée.


## Diagnostic CI — échec initial PR #223
- Les workflows push #48439283804 et PR #48439287191 échouaient pendant `npm test`, pas pendant `npm ci` ni `stamp-sw:check`.
- Trois tests historiques étaient encore liés à l'ancien libellé de groupe « Gestion économique » : `test/journal-ecran.test.js`, `test/payouts-ecran.test.js`, `test/portefeuilles-ecran.test.js`.
- Le Lot 4 ayant déplacé ces entrées dans « Commerce & finances », les assertions cherchaient un groupe qui n'existait plus et recevaient une chaîne vide.
- Correction appliquée : libellés de tests et sélecteurs de groupe mis à jour vers « Commerce & finances ». Les assertions de branchement des vues et de restrictions Superadmin sont conservées.
- Commits correctifs : `65e43e00e2c24f266bb0a1b3aecf96afe2113651`, `1ecbe55323e38839b3691e6e284d4fef2ee34710`, `5dba183a93682de4449a6fe87ed184b4d4e6ec22`.
- Nouvelle CI sur le HEAD `5dba183a93682de4449a6fe87ed184b4d4e6ec22` : push #48439929893 en cours au dernier contrôle ; les runs push associés aux deux autres commits correctifs sont également en cours. Les contrôles initiaux en échec ont été corrigés ; la CI post-fusion du commit final est réussie.


## Addendum de réconciliation — 10/12/2026

- PR #223 fusionnée dans `main` le 10/12/2026 à 00:38:27 UTC ; commit `fc8928c070635fd213c702db865fdaadfccadbf7`.
- CI post-fusion push : runs #4705 et #4706 réussis.
- Le Lot 4 est donc intégré au dépôt. Les règles financières, les prix, les permissions, les tables et les commandes historiques n'ont pas été modifiés par ce lot.
- Recette visuelle navigateur/Android/desktop non réalisée ; reportée à la demande du propriétaire. Aucun déploiement ou fonctionnement en production n'est revendiqué.
