# ÉTAT DE REPRISE AGENT — IKA SÔ

- Dernière mise à jour : 28 novembre 2026 (UTC) — Phase 2 du système économique (première partie)
- Branche : `feature/economie-phase-2` (depuis `main` `babcd13`, qui contient déjà les PR #19, #20, #21 réunies). Non fusionnée.
- Statut général : en cours — migration, règles et service réalisés ; routes, raccord `payments.js` et facture restent à faire.
- Les anciennes fiches par branche (avant réunion) sont dans l'historique git de ce fichier (commit `babcd13`).

## 1. Dernière tâche
Phase 2 : commandes commerciales. Livré : migration `100_commandes.sql` (`ika_commercial_orders`, `ika_order_items` = photographie du prix et des conditions, `ika_order_events`, `ika_payments.order_id` et `currency` défaut XOF), retour arrière `scripts/rollback/100_commandes_down.sql`, règles pures `server/lib/orders.js`, service `server/services/orders.js` (création refusée par le Monetization Manager si fermé, conditions acceptées obligatoires, transitions atomiques, isolation par utilisateur).

## 2. Fichiers modifiés
- Nouveaux : `migrations/100_commandes.sql`, `scripts/rollback/100_commandes_down.sql`, `server/lib/orders.js`, `server/services/orders.js`, `test/orders-rules.test.js`, `test/orders-pg.test.js`.
- Modifié : `test/monetisation-pg.test.js` (retire la migration 100 avant la 098 ; la 100 dépend du catalogue de 098). Une faute de frappe a été introduite dans son commentaire de la ligne 2 (« gênér ») : à corriger.

## 3. Vérifications
- `npm test` sur clone neuf de la branche, avec PostgreSQL 16 local : 668 réussis, 0 échec, 0 ignoré. `npm run stamp-sw:check` : à jour.
- Non exécuté : GitHub Actions sur cette branche (pas de PR ouverte), serveur en ligne, parcours navigateur.

## 4. Points ouverts / blocages
- **Statuts de commande = PROPOSITION de l'agent** (DRAFT, PENDING_PAYMENT, PAID, FULFILLED, CANCELLED, EXPIRED, FAILED, REFUNDED ; voir `server/lib/orders.js`). Le §17.2 du cahier d'ordonnance du système économique (v1.0 du 28/11) n'est pas dans le dépôt : le propriétaire doit la valider ou fournir le §17.2 et le §29.2 (liste des tests de paiement).
- `server/services/orders.js` n'est pas encore branché dans `server/services/index.js` ni exposé par des routes (le test le construit lui-même).
- Catégorie « Propriétaire professionnel » dans les contacts centralisés : toujours à faire (avec accord).
- Contacts centralisés : aucun écran (le lien `/owner#/contacts-centralises` ne mène à rien) ; points de `docs/EXPIRATIONS_ANNONCES.md` §6 ; `server/lib/retention.js` contredit « aucune suppression définitive » (décision du propriétaire).
- `SUIVI_EXECUTION.md`, `CAHIER_DES_CHARGES.md` et `ARCHITECTURE_MONETISATION.md` pas encore mis à jour pour la Phase 2.

## 5. Prochaine tâche exacte
Sur `feature/economie-phase-2` : (1) corriger la faute de frappe ci-dessus ; (2) brancher `createOrders` dans `server/services/index.js` et ajouter les routes (créer une commande, lire les siennes, annuler) ; (3) raccorder `payments.js` : paiement d'une commande, `order_id` et `currency` renseignés, passage PENDING_PAYMENT → PAID par le webhook signé avec montant et devise vérifiés ; (4) facture ; (5) tests de paiement §29.2 ; (6) mettre à jour `SUIVI_EXECUTION.md` ; puis ouvrir la Pull Request. Prochaine migration libre après 100 : 101 (relire `migrations/` avant de nommer).

## 6. Fichiers que le prochain agent doit consulter
1. `ETAT_REPRISE_AGENT.md` — lire en premier.
2. `SUIVI_EXECUTION.md` — section « Système économique ».
3. `ARCHITECTURE_MONETISATION.md` et `AUDIT_SYSTEME_ECONOMIQUE.md` — § commandes et paiements.
4. `server/services/payments.js`, `server/services/orders.js`, `server/lib/orders.js`, `migrations/100_commandes.sql`.
Ne pas relire toute la discussion si ces éléments suffisent.

## 7. Instructions au prochain agent
- Toujours lire `migrations/` avant de nommer une nouvelle migration (consigne du propriétaire) ; garde-fou : `test/depot-integrite.test.js`.
- Retours arrière du plus récent au plus ancien : `scripts/rollback/100`, puis `099`, `098`, `097`.
- Ne rien appliquer sur `main`, la base de production ni Render sans autorisation explicite ; ne pas résoudre un conflit dans l'éditeur web GitHub.
- Après toute modification de `public/` : `npm run stamp-sw`, puis `npm run stamp-sw:check`.
- Ne pas modifier `retention.js` ni inventer les statuts du §17.2 sans validation du propriétaire.
- Ne pas affirmer un test réussi sans l'avoir exécuté ; distinguer réussis, échoués et non exécutés. Répondre en français, de façon concise ; lectures ciblées.
