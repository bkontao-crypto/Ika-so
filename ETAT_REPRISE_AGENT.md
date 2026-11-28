# ÉTAT DE REPRISE AGENT — IKA SÔ

- Dernière mise à jour : 28 novembre 2026 (UTC) — Phase 2 du système économique (troisième partie : migration 101)
- Branche : `feature/economie-phase-2` (depuis `main` `babcd13`, qui contient déjà les PR #19, #20, #21 réunies). Non fusionnée.
- Statut général : en cours — migration 100, règles, service et routes des commandes vérifiés (déclaration du propriétaire) ; migration 101 écrite mais NON VÉRIFIÉE ; raccord `payments.js` et facture restent à faire.
- Les anciennes fiches par branche (avant réunion) sont dans l'historique git de ce fichier (commit `babcd13`).

## 1. Dernière tâche
Migration `101_paiements_commandes.sql` (+ retour arrière) : `ika_payments.offer_code` et `days` deviennent nullables ; `ika_payments_kind_check` accepte `ORDER` ; index unique partiel `ika_payments_order_pending_idx` (au plus un paiement PENDING par `order_id`). Additive, aucune ligne existante modifiée. Le retour arrière refuse de s'exécuter s'il existe des paiements `ORDER`. Aucun code applicatif modifié dans cette tâche.
Avant : faute de frappe, branchement `services.orders`, routes `/api/me/orders` (déclarés vérifiés par le propriétaire) ; migration 100, règles, service des commandes.

## 2. Fichiers modifiés
- Nouveaux (cette tâche) : `migrations/101_paiements_commandes.sql`, `scripts/rollback/101_paiements_commandes_down.sql`.
- Nouveaux (avant) : `server/routes/orders.js`, `test/orders-routes.test.js`, `migrations/100_commandes.sql`, `scripts/rollback/100_commandes_down.sql`, `server/lib/orders.js`, `server/services/orders.js`, `test/orders-rules.test.js`, `test/orders-pg.test.js`.
- Modifiés (avant) : `server/app.js`, `server/services/index.js`, `test/monetisation-pg.test.js`.

## 3. Vérifications
- `npm test` sur la branche avant la migration 101 : déclaré réussi par le propriétaire (nombre de tests et environnement non communiqués ; non exécuté par l'agent). Dernier chiffre connu : 668 réussis, 0 échec, 0 ignoré.
- **Migration 101 : RÉALISÉE, NON VÉRIFIÉE** (environnement de l'agent sans Node ni PostgreSQL). À contrôler : `npm test` complet (la migration s'applique avec les autres, `test/depot-integrite.test.js` : un seul numéro 101), application puis retour arrière 101 puis 100 sur une base de test.
- Non exécuté : GitHub Actions sur cette branche (pas de PR ouverte), serveur en ligne, parcours navigateur.

## 4. Points ouverts / blocages
- **Statuts de commande = PROPOSITION de l'agent** (DRAFT, PENDING_PAYMENT, PAID, FULFILLED, CANCELLED, EXPIRED, FAILED, REFUNDED ; voir `server/lib/orders.js`). Le §17.2 du cahier d'ordonnance du système économique (v1.0 du 28/11) n'est pas dans le dépôt : le propriétaire doit la valider ou fournir le §17.2 et le §29.2 (liste des tests de paiement).
- **Raccord de `server/services/payments.js` non fait** (code d'argent : à écrire avec `npm test` disponible). Constats après lecture : `view` lit `offer_code`/`days` (nullables pour `ORDER`) ; `apply` ne connaît que `PREMIUM` et le cas par défaut met une annonce à la une (il faut une branche `ORDER` : passage PENDING_PAYMENT → PAID, facture avec `label` de la commande, sinon la facture lirait `ika_offers`) ; `refundPaid` retire des jours d'annonce par défaut (branche `ORDER` : ne rien retirer, commande → REFUNDED) ; `webhook` compare `amountXof` à `amount_xof` (ajouter la devise XOF) et appelle `onPaid` avec `listingId` ; `expirePending` doit aussi faire repasser la commande ; `checkout` n'accepte que `BOOST`/`PREMIUM` (ajouter `checkoutOrder`, refus si la devise n'est pas XOF, contrôle du Monetization Manager). `orders.transition` ouvre sa propre transaction : il faudra une variante qui prend la transaction du webhook. L'annulation d'une commande PENDING_PAYMENT reste refusée par la route tant que ce raccord n'existe pas.
- Catégorie « Propriétaire professionnel » dans les contacts centralisés : toujours à faire (avec accord).
- Contacts centralisés : aucun écran (le lien `/owner#/contacts-centralises` ne mène à rien) ; points de `docs/EXPIRATIONS_ANNONCES.md` §6 ; `server/lib/retention.js` contredit « aucune suppression définitive » (décision du propriétaire).
- `SUIVI_EXECUTION.md`, `CAHIER_DES_CHARGES.md` et `ARCHITECTURE_MONETISATION.md` pas encore mis à jour pour la Phase 2 (`SUIVI_EXECUTION.md` est contrôlé par `test/depot-integrite.test.js` : le modifier depuis un environnement qui peut lancer `npm test`).

## 5. Prochaine tâche exacte
Sur `feature/economie-phase-2` : (0) lancer `npm test` pour vérifier la migration 101, et tester son retour arrière ; (1) raccorder `payments.js` (voir §4) : `checkoutOrder`, branche `ORDER` dans `apply`, `refundPaid`, `webhook` (montant et devise vérifiés), `expirePending`, route `/api/me/orders/:id/pay` ; (2) facture de commande ; (3) tests de paiement §29.2 ; (4) mettre à jour `SUIVI_EXECUTION.md` ; puis ouvrir la Pull Request. Prochaine migration libre : 102 (relire `migrations/` avant de nommer).

## 6. Fichiers que le prochain agent doit consulter
1. `ETAT_REPRISE_AGENT.md` — lire en premier.
2. `SUIVI_EXECUTION.md` — section « Système économique ».
3. `ARCHITECTURE_MONETISATION.md` et `AUDIT_SYSTEME_ECONOMIQUE.md` — § commandes et paiements.
4. `server/services/payments.js`, `server/services/orders.js`, `server/routes/orders.js`, `server/lib/orders.js`, `migrations/100_commandes.sql`, `migrations/101_paiements_commandes.sql`, `migrations/008_paiements.sql`, `migrations/044_premium_paiement.sql`.
Ne pas relire toute la discussion si ces éléments suffisent.

## 7. Instructions au prochain agent
- Avant toute modification : relire ce fichier et `SUIVI_EXECUTION.md` sur la branche (consigne du propriétaire : vérifier d'abord si des mises à jour y ont été faites, puis continuer selon ce fichier). Mettre à jour cette fiche à chaque tâche.
- Toujours lire `migrations/` avant de nommer une nouvelle migration (consigne du propriétaire) ; garde-fou : `test/depot-integrite.test.js`.
- Retours arrière du plus récent au plus ancien : `scripts/rollback/101`, puis `100`, `099`, `098`, `097`.
- Ne rien appliquer sur `main`, la base de production ni Render sans autorisation explicite ; ne pas résoudre un conflit dans l'éditeur web GitHub.
- Après toute modification de `public/` : `npm run stamp-sw`, puis `npm run stamp-sw:check`.
- Ne pas modifier `retention.js` ni inventer les statuts du §17.2 sans validation du propriétaire.
- Ne pas affirmer un test réussi sans l'avoir exécuté ; distinguer réussis, échoués et non exécutés. Répondre en français, de façon concise ; lectures ciblées.
