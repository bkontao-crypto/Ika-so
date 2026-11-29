# ÉTAT DE REPRISE AGENT — IKA SÔ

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

## 4. Points ouverts / décisions à confirmer par le propriétaire
- Précision à valider : « abonnement actif » = Premium en cours (`premium_until`), y compris un Premium accordé à la main ; une annonce au-delà du quota n'est possible que s'il reste un crédit libre (crédits des abonnements avec annonces incluses, ou crédits d'une formule de publication déjà payée). Un abonné sans crédit libre voit toujours le message de plafond.
- Choix de conception 3B restants non validés : période à partir de la validation, retour dans le quota après la période, crédit gardé si refus.
- Mise à la une = une annonce par achat ; champ vide = comportement d'avant : non validés explicitement.
- La prolongation gratuite existante (30 jours) s'applique aussi aux annonces payées ; le texte du formulaire annonce « 45 jours sans date de fin » même pour une annonce payée.
- Constaté, non modifié : le plafond ne compte pas les annonces programmées et n'est pas revérifié au renvoi ou à la prolongation ; deux envois simultanés peuvent passer sur la dernière place gratuite.
- Paiement des commandes en XOF seulement. Abonnements : avantages agences (§5.2) et états « Suspendu », « Résilié », « Expirant prochainement » non gérés. Emplacements de sponsoring (§6.2) non gérés.
- Antérieurs : écran des contacts centralisés absent ; `retention.js` contre « aucune suppression définitive » ; `docs/EXPIRATIONS_ANNONCES.md` §6 ; `docs/` des écarts d'annonces expirées (PR #29).

## 5. Prochaine tâche exacte
1. Phase 4 : apporteurs d'affaires. Le texte du cahier d'ordonnance (v1.0 du 28/11) est disponible dans la session de l'agent du 28-29/11 (pièce jointe du propriétaire) : en extraire la section dans `docs/` avant de coder, puis questions au propriétaire par formulaire si nécessaire.

## 6. Fichiers que le prochain agent doit consulter
1. Cette fiche.
2. `SUIVI_EXECUTION.md` — tableau « Système économique ».
3. `ARCHITECTURE_MONETISATION.md` — §9 à §11 ; `server/services/publication-credits.js` ; `server/services/listings.js` (méthode `create`).

## 7. Instructions au prochain agent
- Avant toute modification, vérifier les fichiers de suivi et les mises à jour des autres (`git fetch`, `main` et la branche). Mettre cette fiche à jour à chaque tâche.
- Toujours lire `migrations/` avant de nommer une migration. Prochaine migration libre : 104. Retours arrière du plus récent au plus ancien : 103, 102, 101, 100, 099, 098, 097.
- Rien sur `main`, la base de production ou Render sans autorisation. Ne pas résoudre un conflit dans l'éditeur web GitHub.
- Après toute modification de `public/` : `npm run stamp-sw` puis `stamp-sw:check`.
- Toute monétisation reste désactivée par défaut. Ne jamais présenter un paiement d'essai comme réel. Distinguer tests réussis, échoués, non exécutés.
- Questions au propriétaire : toujours sous forme de formulaire à choix avec des réponses suggérées.
