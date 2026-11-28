# ÉTAT DE REPRISE AGENT — IKA SÔ

- Dernière mise à jour : 28 novembre 2026 (UTC) — Phase 2 du système économique (deuxième partie : routes des commandes) ; résultat de `npm test` rapporté par le propriétaire
- Branche : `feature/economie-phase-2` (depuis `main` `babcd13`, qui contient déjà les PR #19, #20, #21 réunies). Non fusionnée.
- Statut général : en cours — migration, règles, service et routes des commandes réalisés et déclarés vérifiés par le propriétaire ; raccord `payments.js` et facture restent à faire.
- Les anciennes fiches par branche (avant réunion) sont dans l'historique git de ce fichier (commit `babcd13`).

## 1. Dernière tâche
Phase 2, suite : (a) faute de frappe corrigée dans `test/monetisation-pg.test.js` ; (b) `createOrders` branché dans `server/services/index.js` (`services.orders`) ; (c) routes `/api/me/orders` (liste, détail, création, annulation d'un brouillon) dans `server/routes/orders.js`, montées dans `server/app.js`. Le serveur ignore tout prix, total, devise ou statut envoyé par le navigateur ; la commande d'autrui est « introuvable » ; l'annulation par le client n'est permise que pour un brouillon (DRAFT). Livré avant : migration `100_commandes.sql`, retour arrière `scripts/rollback/100_commandes_down.sql`, règles `server/lib/orders.js`, service `server/services/orders.js`.

## 2. Fichiers modifiés
- Nouveaux (cette suite) : `server/routes/orders.js`, `test/orders-routes.test.js`.
- Modifiés (cette suite) : `server/app.js` (montage de `/api/me/orders`), `server/services/index.js` (`orders`), `test/monetisation-pg.test.js` (commentaire ligne 2).
- Nouveaux (avant) : `migrations/100_commandes.sql`, `scripts/rollback/100_commandes_down.sql`, `server/lib/orders.js`, `server/services/orders.js`, `test/orders-rules.test.js`, `test/orders-pg.test.js`.

## 3. Vérifications
- Avant cette suite : `npm test` sur clone neuf de la branche, PostgreSQL 16 local : 668 réussis, 0 échec, 0 ignoré. `npm run stamp-sw:check` : à jour.
- Pour cette suite (routes, branchement, ligne 2) : le propriétaire a indiqué le 28/11/2026 que les résultats de `npm test` passent. Déclaration du propriétaire : nombre de tests, environnement et commande exacte non communiqués ; non exécuté par l'agent (environnement sans Node ni PostgreSQL). Rien dans `public/` n'a été modifié : pas de `stamp-sw` nécessaire.
- Non exécuté : GitHub Actions sur cette branche (pas de PR ouverte), serveur en ligne, parcours navigateur.

## 4. Points ouverts / blocages
- **Statuts de commande = PROPOSITION de l'agent** (DRAFT, PENDING_PAYMENT, PAID, FULFILLED, CANCELLED, EXPIRED, FAILED, REFUNDED ; voir `server/lib/orders.js`). Le §17.2 du cahier d'ordonnance du système économique (v1.0 du 28/11) n'est pas dans le dépôt : le propriétaire doit la valider ou fournir le §17.2 et le §29.2 (liste des tests de paiement).
- **Raccord des paiements non fait** (volontairement laissé à un agent capable d'exécuter `npm test` avec PostgreSQL : code d'argent, à ne pas écrire à l'aveugle). Constats pour le faire : `ika_payments.offer_code` est `NOT NULL` avec clé étrangère vers `ika_offers`, `days` est `NOT NULL`, et `ika_payments_kind_check` n'accepte que `BOOST` et `PREMIUM` (migrations 008 et 044) : une migration 101 devra les assouplir pour un type `ORDER` (relire aussi 076 et les autres migrations qui touchent `ika_payments`). `orders.transition` ouvre sa propre transaction : il faudra une variante qui prend la transaction du webhook (`apply` et `webhook` de `payments.js` travaillent dans `tx`). L'annulation d'une commande PENDING_PAYMENT reste refusée par la route tant que ce raccord n'existe pas (un paiement peut encore être confirmé). Le fournisseur ne gère que le XOF (`amount_xof`) : refuser le paiement en ligne d'une commande dans une autre devise.
- Catégorie « Propriétaire professionnel » dans les contacts centralisés : toujours à faire (avec accord).
- Contacts centralisés : aucun écran (le lien `/owner#/contacts-centralises` ne mène à rien) ; points de `docs/EXPIRATIONS_ANNONCES.md` §6 ; `server/lib/retention.js` contredit « aucune suppression définitive » (décision du propriétaire).
- `SUIVI_EXECUTION.md`, `CAHIER_DES_CHARGES.md` et `ARCHITECTURE_MONETISATION.md` pas encore mis à jour pour la Phase 2 (`SUIVI_EXECUTION.md` est contrôlé par `test/depot-integrite.test.js` : le modifier depuis un environnement qui peut lancer `npm test`).

## 5. Prochaine tâche exacte
Sur `feature/economie-phase-2`, dans un environnement qui exécute `npm test` avec PostgreSQL : (0) FAIT (déclaré par le propriétaire le 28/11/2026) ; (1) migration 101 puis raccorder `payments.js` : paiement d'une commande (`order_id` et `currency` renseignés), passage PENDING_PAYMENT → PAID par le webhook signé avec montant et devise vérifiés, route de paiement `/api/me/orders/:id/pay` ; (2) facture de commande ; (3) tests de paiement §29.2 ; (4) mettre à jour `SUIVI_EXECUTION.md` ; puis ouvrir la Pull Request. Prochaine migration libre : 101 (relire `migrations/` avant de nommer).

## 6. Fichiers que le prochain agent doit consulter
1. `ETAT_REPRISE_AGENT.md` — lire en premier.
2. `SUIVI_EXECUTION.md` — section « Système économique ».
3. `ARCHITECTURE_MONETISATION.md` et `AUDIT_SYSTEME_ECONOMIQUE.md` — § commandes et paiements.
4. `server/services/payments.js`, `server/services/orders.js`, `server/routes/orders.js`, `server/lib/orders.js`, `migrations/100_commandes.sql`, `migrations/008_paiements.sql`, `migrations/044_premium_paiement.sql`.
Ne pas relire toute la discussion si ces éléments suffisent.

## 7. Instructions au prochain agent
- Avant toute modification : relire ce fichier et `SUIVI_EXECUTION.md` sur la branche (consigne du propriétaire : vérifier d'abord si des mises à jour y ont été faites, puis continuer selon ce fichier).
- Toujours lire `migrations/` avant de nommer une nouvelle migration (consigne du propriétaire) ; garde-fou : `test/depot-integrite.test.js`.
- Retours arrière du plus récent au plus ancien : `scripts/rollback/100`, puis `099`, `098`, `097`.
- Ne rien appliquer sur `main`, la base de production ni Render sans autorisation explicite ; ne pas résoudre un conflit dans l'éditeur web GitHub.
- Après toute modification de `public/` : `npm run stamp-sw`, puis `npm run stamp-sw:check`.
- Ne pas modifier `retention.js` ni inventer les statuts du §17.2 sans validation du propriétaire.
- Ne pas affirmer un test réussi sans l'avoir exécuté ; distinguer réussis, échoués et non exécutés. Répondre en français, de façon concise ; lectures ciblées.
