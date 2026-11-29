# ÉTAT DE REPRISE AGENT — IKA SÔ

- Dernière mise à jour : 29 novembre 2026, 01 h 10 (Africa/Bamako = UTC) — Phase 3B terminée en local
- Branche : `feature/publication-payante` (depuis `main` `9d12aa9`, 3A comprise : PR #26). Non fusionnée : fusion seulement après vérification du propriétaire (décision C).
- Statut général : prêt à valider.
- Les fiches précédentes sont dans l'historique git de ce fichier.

## 0. EN COURS (29/11, 01 h 10) — nombre d'annonces par formule
Demande du propriétaire : nombre d'annonces réglable par formule. Décisions : abonnement = annonces EN PLUS du gratuit ; mise à la une = une annonce par achat. Plan : champ produit `quantity` figé dans la commande (migration 103), activateurs, Owner Center, page Formules, tests.

## 1. Dernière tâche
Phase 3B, publication payante, commencée par un agent (`7f831b1`, `531dc63`) et terminée ensuite : crédits branchés (création, modération, dates), bug corrigé (le module paraissait toujours fermé), écran client `#/formules`. Règles : `ARCHITECTURE_MONETISATION.md` §11.

## 2. Fichiers modifiés
- Nouveaux : migration 102 et retour arrière, `server/lib/publication-credits.js`, `server/services/publication-credits.js`, `public/js/pages/formules.js`, `test/publication-credits-rules.test.js`, `test/publication-payante-pg.test.js`.
- Modifiés : `server/services/{index,listings,moderation,listing-expiry,monetization,economy-activators}.js`, `server/routes/index.js`, `public/js/app.js`, `public/js/pages/{account,payments,publish}.js`, `public/sw.js`, `test/commandes-pg.test.js` (module VERIFICATION, sans activateur), docs.

## 3. Vérifications
- `npm test` avec PostgreSQL 16 local : 677 réussis, 0 échec, 0 ignoré. `npm run stamp-sw:check` : à jour.
- Chromium (serveur local, paiement d'essai) : catalogue fermé puis ouvert, mise en avant désactivée sans annonce publiée, conditions obligatoires, achat → webhook 200 → « Service activé », solde, mobile sans débordement, aucune erreur console.
- Non exécuté : formulaire de publication au navigateur (renvoi vers les formules), achat de mise en avant et d'abonnement au navigateur, thème sombre, CI GitHub, production, CinetPay/PayDunya réels.

## 4. Points ouverts / décisions à confirmer par le propriétaire
- Choix de conception (crédits, période à partir de la validation, retour dans le quota après la période, crédit gardé si refus, crédits utilisés non repris au remboursement) : non encore validés.
- La prolongation gratuite existante (30 jours) s'applique aussi aux annonces payées.
- Le texte du formulaire de publication annonce « 45 jours sans date de fin » : pour une annonce payée, c'est la durée de la formule.
- Constaté, non modifié : le plafond ne compte pas les annonces programmées et n'est pas revérifié au renvoi ou à la prolongation ; deux envois simultanés peuvent passer sur la dernière place gratuite.
- Paiement des commandes en XOF seulement. Abonnements : avantages agences (§5.2) et états « Suspendu », « Résilié », « Expirant prochainement » non gérés. Emplacements de sponsoring (§6.2) non gérés.
- Antérieurs : écran des contacts centralisés absent ; `retention.js` contre « aucune suppression définitive » ; `docs/EXPIRATIONS_ANNONCES.md` §6.

## 5. Prochaine tâche exacte
1. Faire valider la 3B par le propriétaire (points du §4), puis fusion sur son accord.
2. Ensuite, Phase 4 : apporteurs d'affaires. Lire d'abord `AUDIT_SYSTEME_ECONOMIQUE.md` (entrée correspondante) ; demander le texte du cahier d'ordonnance si les règles manquent dans le dépôt.

## 6. Fichiers que le prochain agent doit consulter
1. Cette fiche.
2. `SUIVI_EXECUTION.md` — tableau « Système économique ».
3. `ARCHITECTURE_MONETISATION.md` — §9 à §11.

## 7. Instructions au prochain agent
- Avant toute modification, vérifier les fichiers de suivi et les mises à jour des autres (`git fetch`, `main` et la branche). Mettre cette fiche à jour à chaque tâche.
- Prochaine migration libre : 103. Retours arrière du plus récent au plus ancien : 102, 101, 100, 099, 098, 097.
- Rien sur `main`, la base de production ou Render sans autorisation. Ne pas résoudre un conflit dans l'éditeur web GitHub.
- Après toute modification de `public/` : `npm run stamp-sw` puis `stamp-sw:check`.
- Toute monétisation reste désactivée par défaut. Ne jamais présenter un paiement d'essai comme réel. Distinguer tests réussis, échoués, non exécutés.
