# ÉTAT DE REPRISE AGENT — IKA SÔ

- **Dernière mise à jour :** 29 novembre 2026 (UTC) — Phase 2 du système économique : correction du rollback de la migration 101 après échec de GitHub Actions (PR #25)
- **Branche :** `feature/economie-phase-2` (depuis `main` `babcd13`, qui contient déjà les PR #19, #20 et #21 fusionnées). PR #25 ouverte, non fusionnée.
- **Statut général :** en cours — commandes (migration 100, règles, service, routes) vérifiées ; migration 101 : correction appliquée, en attente d'une nouvelle exécution de GitHub Actions ; raccord de `payments.js` et gestion de la facture restent à faire.
- Les anciennes fiches par branche (avant fusion) se trouvent dans l'historique Git de ce fichier (commit `babcd13`).

## 1. Dernière tâche
GitHub Actions (job `test`, PR #25) échouait depuis le commit `8eeadb9` (migration 101), alors que les commits précédents étaient au vert. Cause identifiée par lecture de `test/rollback-scripts.test.js` (les journaux d'exécution n'étant pas accessibles à l'agent) : `scripts/rollback/101_paiements_commandes_down.sql` ne contenait ni `begin;` / `commit;`, ni `delete from _migrations where name = '101_paiements_commandes.sql';`, deux règles vérifiées par ce test. Script corrigé (ajout de la transaction et de la suppression dans `_migrations`). Aucune autre modification n'a été effectuée.

Pour mémoire : la migration `101_paiements_commandes.sql` rend `ika_payments.offer_code` et `days` nullables, permet à `ika_payments_kind_check` d'accepter `ORDER`, et ajoute l'index unique partiel `ika_payments_order_pending_idx` (au plus un paiement `PENDING` par commande). Le script de rollback refuse de s'exécuter s'il existe des paiements de type `ORDER`.

## 2. Fichiers modifiés
- **Cette tâche :** `scripts/rollback/101_paiements_commandes_down.sql`.
- **Précédemment :** `migrations/101_paiements_commandes.sql`, `server/routes/orders.js`, `test/orders-routes.test.js`, `migrations/100_commandes.sql`, `scripts/rollback/100_commandes_down.sql`, `server/lib/orders.js`, `server/services/orders.js`, `test/orders-rules.test.js`, `test/orders-pg.test.js`, `server/app.js`, `server/services/index.js`, `test/monetisation-pg.test.js`.

## 3. Vérifications
- **GitHub Actions :** réussi jusqu'à `1bfe66f` ; échec sur `8eeadb9` et `9a8b6ce` (migration 101). Cause probable : voir §1. **Correction non encore vérifiée** : attendre le résultat de GitHub Actions sur le commit de cette fiche ; ne pas déclarer le build réussi avant confirmation.
- **Non exécuté par l'agent :** `npm test` (ni Node ni PostgreSQL ne sont disponibles dans son environnement). Si GitHub Actions échoue encore, consulter le journal du job `test` pour identifier le test réellement en échec.
- **Point de vigilance :** à l'étape 7 de `test/monetisation-pg.test.js`, le rollback ne retire pas la migration `101` avant la `100` (le test devrait passer tel quel, mais il serait plus propre de retirer `101`, puis `100`, puis `098`, et d'attendre `098`, `100` et `101` après `migrate`).
- **Non exécuté :** serveur en ligne, parcours navigateur.

## 4. Points ouverts / blocages
- **Statuts de commande = PROPOSITION de l'agent** (`DRAFT`, `PENDING_PAYMENT`, `PAID`, `FULFILLED`, `CANCELLED`, `EXPIRED`, `FAILED`, `REFUNDED` ; voir `server/lib/orders.js`). Le §17.2 du cahier d'ordonnance du système économique (v1.0 du 28/11) n'est pas présent dans le dépôt : le propriétaire doit valider cette proposition ou fournir le §17.2 ainsi que le §29.2 (liste des tests de paiement).
- **Raccord de `server/services/payments.js` non effectué** (code sensible lié aux paiements : à écrire dans un environnement disposant de `npm test`). Constats après lecture :
  - `view` lit `offer_code` et `days` (nullables pour `ORDER`) ;
  - `apply` ne gère que `PREMIUM` et, par défaut, passe une annonce à la une : il faut ajouter une branche `ORDER` (transition `PENDING_PAYMENT` → `PAID`, génération de facture avec le `label` de la commande afin d'éviter une lecture dans `ika_offers`) ;
  - `refundPaid` retire par défaut des jours d'annonce : ajouter une branche `ORDER` pour ne rien retirer et faire passer la commande à `REFUNDED` ;
  - `webhook` compare `amountXof` à `amount_xof` (ajouter la vérification de la devise `XOF`) et appelle `onPaid` avec `listingId` ;
  - `expirePending` doit également mettre à jour l'état de la commande associée ;
  - `checkout` n'accepte que `BOOST` et `PREMIUM` : ajouter `checkoutOrder`, refuser toute devise autre que `XOF` et vérifier le *Monetization Manager*.
  - `orders.transition` ouvre sa propre transaction : il faudra prévoir une variante acceptant la transaction ouverte par le webhook. Tant que ce raccord n'est pas en place, l'annulation d'une commande `PENDING_PAYMENT` reste refusée par la route.
- **Catégorie « Propriétaire professionnel » dans les contacts centralisés :** toujours à faire (avec accord du propriétaire).
- **Contacts centralisés :** aucun écran disponible (le lien `/owner#/contacts-centralises` ne mène à aucune vue) ; points du §6 de `docs/EXPIRATIONS_ANNONCES.md` à traiter ; `server/lib/retention.js` contredit la règle « aucune suppression définitive » (décision à prendre par le propriétaire).
- **Documentation non mise à jour pour la Phase 2 :** `SUIVI_EXECUTION.md`, `CAHIER_DES_CHARGES.md` et `ARCHITECTURE_MONETISATION.md` n'ont pas encore été actualisés (`SUIVI_EXECUTION.md` étant vérifié par `test/depot-integrite.test.js`, il doit être modifié depuis un environnement pouvant exécuter `npm test`).

## 5. Prochaine tâche exacte
Sur `feature/economie-phase-2` :
0. Vérifier que GitHub Actions est au vert après la correction du rollback de la migration 101 (sinon lire les journaux et corriger) ;
1. Raccorder `payments.js` (voir §4) : `checkoutOrder`, branche `ORDER` dans `apply`, `refundPaid`, `webhook` (montant et devise vérifiés), `expirePending`, et route `/api/me/orders/:id/pay` ;
2. Implémenter la facture de commande ;
3. Ajouter les tests de paiement prévus au §29.2 ;
4. Mettre à jour `SUIVI_EXECUTION.md` ;
5. Demander la fusion de la PR #25.

Prochaine migration disponible : `102` (relire le dossier `migrations/` avant de fixer le nom).

## 6. Fichiers que le prochain agent doit consulter
1. `ETAT_REPRISE_AGENT.md` — à lire en premier.
2. `SUIVI_EXECUTION.md` — section « Système économique ».
3. `ARCHITECTURE_MONETISATION.md` et `AUDIT_SYSTEME_ECONOMIQUE.md` — sections commandes et paiements.
4. `test/rollback-scripts.test.js` (règles des scripts de rollback : `begin;` / `commit;`, `delete from _migrations`, pas de `cascade`), `server/services/payments.js`, `server/services/orders.js`, `server/routes/orders.js`, `server/lib/orders.js`, `migrations/100_commandes.sql`, `migrations/101_paiements_commandes.sql`, `migrations/008_paiements.sql`, `migrations/044_premium_paiement.sql`.

Il est inutile de relire l'intégralité de la discussion si ces éléments suffisent.

## 7. Instructions au prochain agent
- **Avant toute modification :** relire ce fichier et `SUIVI_EXECUTION.md` sur la branche (consigne du propriétaire : vérifier d'abord si des mises à jour y ont été apportées, puis poursuivre selon cette fiche). Mettre à jour cette fiche à chaque tâche.
- **Migrations :** toujours consulter le dossier `migrations/` avant de nommer une nouvelle migration (consigne du propriétaire ; garde-fou : `test/depot-integrite.test.js`). Chaque migration doit disposer de son script `scripts/rollback/<nom>_down.sql` conforme à `test/rollback-scripts.test.js`.
- **Ordre des rollbacks :** du plus récent au plus ancien (`scripts/rollback/101`, puis `100`, `099`, `098`, `097`).
- **Déploiements et Git :** ne rien appliquer sur `main`, la base de production ni Render sans autorisation explicite ; ne pas résoudre de conflit dans l'éditeur web GitHub.
- **Service Worker :** après toute modification dans `public/`, exécuter `npm run stamp-sw`, puis `npm run stamp-sw:check`.
- **Monétisation :** reste désactivée par défaut. Ne jamais présenter un paiement de test comme un paiement réel.
- **Tests :** distinguer clairement les tests réussis, les tests en échec et les tests non exécutés.