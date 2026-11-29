# ÉTAT DE REPRISE AGENT — IKA SÔ

 test/publication-abonne-pg
- Dernière mise à jour : 29 novembre 2026, ~10 h 40 (Africa/Bamako = UTC) — scénario PostgreSQL « abonné + module fermé » et recette navigateur 3B terminés
- Branche : `test/publication-abonne-pg` (depuis `main` `304bbc0`, PR #34 déjà fusionnée). Non fusionnée.
- Statut général : tâches 2 et 3 de la fiche précédente terminées et vérifiées en local ; prochaine : Phase 4.
- Les fiches précédentes sont dans l'historique git de ce fichier.

## 1. Dernière tâche
Recette navigateur 3B (Chromium, serveur local, fournisseur d'essai signé) : formulaire « Nouveau produit » avec le champ « Annonces incluses » ; `#/formules` : trois sections, achat refusé sans acceptation des conditions, puis commande → paiement → webhook 200 → « Crédits de publication disponibles : 5 » ; mobile sombre sans débordement (site et Owner Center) ; aucune erreur console. Aucun fichier de code modifié (script de recette hors dépôt).

Avant cela — Étape 10 ajoutée à `test/annonces-par-formule-pg.test.js` (décision du 29/11 : un abonnement actif ouvre la publication) :
- module PUBLICATION fermé, abonné Premium avec crédits libres : l'annonce au-delà du quota gratuit est acceptée et consomme un crédit ;
- non-abonné possédant un crédit : refus « Plafond atteint » (sans renvoi vers « Formules »), crédit intact ;
- coupure générale de la monétisation : refus même pour l'abonné, aucun crédit consommé.
Étape 1 de la fiche précédente : PR #34 déjà fusionnée dans `main` (`304bbc0`).

## 2. Fichiers modifiés
- `test/annonces-par-formule-pg.test.js` — étape 10, `submit(who)` paramétré.
- `SUIVI_EXECUTION.md` — ligne « 3B (décision) » passée à TERMINÉ ET VÉRIFIÉ (local).
- Cette fiche.

## 3. Vérifications
- `node --test test/annonces-par-formule-pg.test.js` (PostgreSQL 16 local) — réussi.
- `npm test` avec `DATABASE_URL_TEST` (base `ika_test` recréée) — 687 réussis, 0 échec, 0 ignoré.
- `npm run stamp-sw:check` — à jour (rien dans `public/` modifié).
- Recette navigateur 3B — réussie (voir §1).
- Non exécuté : GitHub Actions de la branche, navigateur, production.
=======
- Dernière mise à jour : 29 novembre 2026 (UTC) — Phase 4 (apporteurs d'affaires), socle : migration 104, règles pures, tests, note de conception
- Branche : `feature/apporteurs-socle` (depuis `main` `304bbc0`). Pas encore de PR. La PR #35 (test PostgreSQL abonnement/publication, checks verts) est ouverte, non fusionnée : elle modifie aussi cette fiche, donc un conflit sur ce fichier est probable à la fusion du second (ne pas le résoudre dans l'éditeur web ; voir §7).
- Statut général : socle écrit, NON VÉRIFIÉ (l'agent n'a ni Node ni PostgreSQL) ; en attente de GitHub Actions.
- Les fiches précédentes sont dans l'historique git de ce fichier.

## 1. Dernière tâche
Le propriétaire a fourni le cahier d'ordonnance complet (28/11/2026) et répondu par formulaire : (1) première livraison de la Phase 4 = « propriétaire apporté » + « agence cliente » ; (2) conflit entre apporteurs : le premier gagne ; (3) validité d'une attribution : 30 jours par défaut, réglable. Réalisé : migration `104_apporteurs.sql` (5 tables, additive, rien d'actif par défaut) et son retour arrière ; `server/lib/referral-rules.js` (code de parrainage, durée de validité, `resolveClaim` : le premier apporteur gagne, pas d'auto-parrainage, contestation gélée ; `commissionDue` : attribution en cours + résultat dans la validité + barème actif + même devise) ; `test/referral-rules.test.js` ; conception et décisions dans `docs/PHASE_4_APPORTEURS.md`. Aucun service, route ni interface encore : rien n'est branché sur l'application, donc aucun comportement existant ne change.

## 2. Fichiers modifiés
- Nouveaux : `migrations/104_apporteurs.sql`, `scripts/rollback/104_apporteurs_down.sql`, `server/lib/referral-rules.js`, `test/referral-rules.test.js`, `docs/PHASE_4_APPORTEURS.md`.
- Modifié : cette fiche. Rien dans `public/` (pas de `stamp-sw`).

## 3. Vérifications
- **Non exécuté** : `npm test` (pas de Node ni PostgreSQL dans l'environnement de l'agent). La migration 104 et son retour arrière sont écrits mais jamais appliqués. Points à surveiller : `test/rollback-scripts.test.js` (retour arrière conforme), `test/depot-integrite.test.js` (numéro 104 unique), clés étrangères vers `ika_users (id)`.
- Les tests purs ont été relus ligne à ligne par l'agent, sans exécution.
- Avant cette tâche : PR #34 fusionnée ; PR #35 : 2 checks `test` réussis sur `95920ca`.
main

## 4. Points ouverts / décisions à confirmer par le propriétaire
- Texte du règlement des apporteurs (version, contenu) et pièces justificatives de l'inscription (téléversement) : à fournir / à décider.
- Permissions du programme (consulter, valider un partenaire, valider une commission, gérer les barèmes) : noms à définir avec le système existant `economie.*`.
- Précision de la Phase 3B encore à valider : « abonnement actif » = Premium en cours, y compris accordé à la main. Autres points 3B restants : période à partir de la validation, retour dans le quota après la période, crédit gardé si refus ; mise à la une = une annonce par achat.
- Constat non modifié : le plafond ne compte pas les annonces programmées ; deux envois simultanés peuvent passer sur la dernière place gratuite ; paiements en XOF seulement ; abonnements : avantages agences (§5.2) et états suspendu/résilié/expirant non gérés ; sponsoring par emplacement (§6.2) non géré.
- Antérieurs : écran des contacts centralisés absent ; `retention.js` contre « aucune suppression définitive » ; `docs/EXPIRATIONS_ANNONCES.md` §6.
- Branches anciennes à supprimer par le propriétaire : `feature/publication-payante`, `feature/abonnement-ouvre-publication`, `feature/economie-phase-2`.

## 5. Prochaine tâche exacte
test/publication-abonne-pg
1. Phase 4 : apporteurs d'affaires. Le texte du cahier d'ordonnance (v1.0 du 28/11) est disponible dans la session de l'agent du 28-29/11 (pièce jointe du propriétaire) : en extraire la section dans `docs/` avant de coder, puis questions au propriétaire par formulaire si nécessaire.
1. Ouvrir une PR de `feature/apporteurs-socle` vers `main` pour lancer GitHub Actions ; si ça échoue, lire le journal du job `test` et corriger.
2. Phase 4, étape 2 (voir `docs/PHASE_4_APPORTEURS.md`) : service `server/services/referral.js` + routes, catégorie `PARTNER` dans `monetization.categoriesOf`, tests PostgreSQL. Avant de coder : lire `server/services/index.js`, `server/app.js`, `server/lib/permissions*`, `advertiser-applications.js`.
3. Fusionner d'abord la PR #35 (propriétaire).
main

## 6. Fichiers que le prochain agent doit consulter
1. Cette fiche.
2. `docs/PHASE_4_APPORTEURS.md` ; `server/lib/referral-rules.js` ; `migrations/104_apporteurs.sql`.
3. `SUIVI_EXECUTION.md` — tableau « Système économique » ; `ARCHITECTURE_MONETISATION.md` — §9 à §11.

## 7. Instructions au prochain agent
- Avant toute modification, vérifier les fichiers de suivi et les mises à jour des autres (`main`, PR ouvertes, branches). Mettre cette fiche à jour à chaque tâche.
- Si cette branche et la PR #35 touchent la fiche : une fois `main` mis à jour, fusionner `main` dans la branche avec l'outil de mise à jour de branche, puis réécrire la fiche en conservant le contenu des deux ; ne pas résoudre dans l'éditeur web GitHub.
- Toujours lire `migrations/` avant de nommer une migration. Prochaine migration libre : 105. Retours arrière du plus récent au plus ancien : 104, 103, 102, 101, 100, 099, 098, 097.
- Rien sur `main`, la base de production ou Render sans autorisation.
- Après toute modification de `public/` : `npm run stamp-sw` puis `stamp-sw:check`.
- Toute monétisation reste désactivée par défaut. Ne jamais présenter un paiement d'essai comme réel. Distinguer tests réussis, échoués, non exécutés.
- Questions au propriétaire : toujours sous forme de formulaire à choix avec des réponses suggérées.
