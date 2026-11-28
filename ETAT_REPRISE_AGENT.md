# ÉTAT DE REPRISE AGENT — IKA SÔ

- Dernière mise à jour : 28 novembre 2026, 23 h 20 (Africa/Bamako = UTC) — Phase 2 terminée ; « Propriétaire professionnel » ajouté aux contacts centralisés
- Branche : `feature/systeme-economique-ika-so` (reprise depuis `main` `2e3f290`, qui contient la Phase 1 et la « première partie » de la Phase 2 de l'autre agent, PR #23). Non fusionnée : fusion dans `main` seulement après vérification du propriétaire (décision C).
- Statut général : Phase 2 terminée et vérifiée en local ; Phase 3 à faire.
- Les fiches précédentes sont dans l'historique git de ce fichier (commits `6962f31`, `babcd13`).

## 1. Dernière tâche
Ajout de la catégorie « Propriétaire professionnel » (`PRO_OWNER`) aux contacts centralisés (décision B) : interrupteur propre, désactivé par défaut, rang Premium > Agence > Propriétaire professionnel > Annonceur > Standard (choix de l'agent, inscrit au cahier §4.5). Fichiers : `server/lib/contact-central.js`, `server/services/contact-central.js`, `test/contact-central.test.js`, `test/contact-central-service.test.js`, `CAHIER_DES_CHARGES.md`. `npm test` 670/670.

Avant cela — Phase 2 (commandes) terminée en réunissant deux travaux parallèles. La migration 100 de l'autre agent est conservée sans modification (elle a pu être appliquée). Ajouts :
- migration 101 : statuts du §17.2 du cahier, référence `CMD-AAAA-NNNNNN`, suivi, paiements `ORDER`, factures avec devise ;
- service unique `server/services/orders.js` : création, paiement par webhook signé, annulation, remboursement, Owner Center, activateurs. Son API est conservée : `createOrder`, `transition`, `get`, `listMine` ;
- routes `/api/orders*` et `/api/staff/economy/orders*` ;
- écran Owner « Commandes » ;
- page client Paiements avec la devise.

Statuts : la proposition provisoire de la migration 100 (PENDING_PAYMENT, FULFILLED) est remplacée par les 10 statuts du §17.2 du cahier, texte fourni par le propriétaire (v1.0 du 28/11).

## 2. Fichiers modifiés
- Nouveaux :
  - `migrations/101_commandes_paiements.sql`
  - `scripts/rollback/101_commandes_paiements_down.sql`
  - `test/commandes-pg.test.js`
- Réécrits (réunion des deux travaux) :
  - `server/lib/orders.js`
  - `server/services/orders.js`
  - `test/orders-rules.test.js`
- Adaptés :
  - `test/orders-pg.test.js` : statuts §17.2 et service branché ; tous ses scénarios sont conservés ;
  - `test/monetisation-pg.test.js` : retour arrière 101 → 100 → 098, et faute « gênér » corrigée.
- Modifiés :
  - `server/services/payments.js` : paiements de commande, crochets, devise ;
  - `server/services/index.js` ;
  - `server/routes/index.js` ;
  - `public/js/owner/v-economy.js`, `public/js/owner/main.js`, `public/css/owner-modern.css` ;
  - `public/js/pages/payments.js` ;
  - `public/sw.js` (stamp).
- Docs : `ARCHITECTURE_MONETISATION.md` (§6 et §9), `SUIVI_EXECUTION.md` (tableau « Système économique »), cette fiche.

## 3. Vérifications
- `npm test` avec `DATABASE_URL_TEST` sur PostgreSQL 16 local (base `ika_test` recréée) : 669 réussis, 0 échec, 0 ignoré.
- `npm run stamp-sw:check` : à jour.
- Navigateur Chromium (serveur local, fournisseur d'essai signé) :
  - parcours : commande → paiement → webhook 200 → « Paiement confirmé » → facture ;
  - détail de la commande dans l'Owner Center ;
  - mobile sombre sans débordement ;
  - aucune erreur console.
- Non exécuté : CI GitHub de la branche, production, CinetPay et PayDunya réels (jamais testés).

## 4. Points ouverts / blocages
- Paiement des commandes limité au XOF. Une autre devise est refusée par un 409 tant qu'aucun fournisseur multi-devise n'est raccordé.
- Aucun activateur de module n'est branché : une commande payée reste « Paiement confirmé » (Phase 3).
- Points antérieurs inchangés :
  - écran des contacts centralisés absent ;
  - `retention.js` contre « aucune suppression définitive » ;
  - `docs/EXPIRATIONS_ANNONCES.md` §6.

## 5. Prochaine tâche exacte
Phase 3 : brancher, via `orders.registerActivator`, les activateurs PUBLICATION, SUBSCRIPTIONS et SPONSORED. Pour chacun :
   - activer à « Paiement confirmé » ;
   - gérer la durée (`expires_at`) ;
   - désactiver au remboursement ;
   - écrire les tests PostgreSQL.

Prochaine migration libre : 102. Relire `migrations/` avant de nommer.

## 6. Fichiers que le prochain agent doit consulter
1. `ETAT_REPRISE_AGENT.md` — lire en premier.
2. `ARCHITECTURE_MONETISATION.md` — §4 (parcours historiques), §5 (catalogue), §9 (commandes).
3. `SUIVI_EXECUTION.md` — tableau « Système économique ».
4. `server/services/orders.js`, `server/services/payments.js`, `server/services/monetization.js`.

Ne pas relire toute la discussion si ces éléments suffisent.

## 7. Instructions au prochain agent
- Avant toute modification, vérifier les fichiers de suivi et les mises à jour faites par d'autres (`git fetch`, `main` et la branche).
- Retours arrière, du plus récent au plus ancien : `101`, `100`, `099`, `098`, `097`.
- Ne rien appliquer sur `main`, la base de production ou Render sans autorisation explicite. Ne pas résoudre un conflit dans l'éditeur web GitHub.
- Après toute modification de `public/` : `npm run stamp-sw`, puis `npm run stamp-sw:check`.
- Toute monétisation reste désactivée par défaut. Ne jamais présenter un paiement d'essai comme réel.
- Distinguer les tests réussis, échoués et non exécutés.
