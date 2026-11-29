# ÉTAT DE REPRISE AGENT — IKA SÔ

feature/apporteurs-affaires
- Dernière mise à jour : 29 novembre 2026, ~11 h 30 (Africa/Bamako = UTC) — Phase 4 (apporteurs d'affaires), partie serveur terminée
- Branche : `feature/apporteurs-affaires` (depuis `test/publication-abonne-pg`, elle-même issue de `main` `304bbc0` : contient aussi le scénario PostgreSQL et la recette 3B). Non fusionnée.
- Statut général : Phase 4 serveur terminée et vérifiée en local ; écrans de la Phase 4 à faire.
- Les fiches précédentes sont dans l'historique git de ce fichier.

## 1. Dernière tâche
Phase 4, partie serveur : programme des apporteurs d'affaires (cahier §14, extrait dans `docs/CAHIER_APPORTEURS.md`).
- Décisions du propriétaire (29/11, formulaire) : premier apporteur prioritaire ; 90 jours de validité par défaut ; commissions validées à la main ; aucun paiement en Phase 4.
- Inscription (règlement versionné accepté), validation par l'équipe, code de 8 caractères, lien `/?ref=CODE` capté à l'inscription (`referralCode`).
- Prospects déclarés, priorité au premier apporteur (verrou par prospect, perdant enregistré avec motif), commissions au montant copié du barème (0 et inactif par défaut), validation/blocage/refus manuels, contestations, espace apporteur (§14.7), historique et journal d'audit.
- Aucun multiniveau (pas de parrain, aucune activité de recrutement). Programme fermé si la monétisation générale ou le module REFERRAL est coupé ; catégorie PARTNER = inscription validée.

Avant cela (même journée) : scénario PostgreSQL « abonné + module fermé » (687/687) et recette navigateur 3B réussie.

## 2. Fichiers modifiés
- Nouveaux : `migrations/104_apporteurs_affaires.sql`, `scripts/rollback/104_apporteurs_affaires_down.sql`, `server/lib/referral.js`, `server/services/referrals.js`, `test/apporteurs.test.js`, `test/apporteurs-pg.test.js`, `docs/CAHIER_APPORTEURS.md`.
- Modifiés : `server/services/index.js`, `server/services/monetization.js` (catégorie PARTNER), `server/routes/index.js` (routes `/referral/*`, `/me/referral`, `/staff/economy/referral*`, code à l'inscription).
- Docs : `ARCHITECTURE_MONETISATION.md` §12, `CAHIER_DES_CHARGES.md` §8 (décisions du 29/11), `SUIVI_EXECUTION.md`, cette fiche.

## 3. Vérifications
- `node --test test/apporteurs.test.js test/apporteurs-pg.test.js` — réussis (4 + 1 test de 11 étapes).
- `npm test` avec `DATABASE_URL_TEST` (PostgreSQL 16 local) — 692 réussis, 0 échec, 0 ignoré.
- Non exécuté : GitHub Actions, navigateur (aucun écran encore), production.

## 4. Points ouverts / décisions à confirmer par le propriétaire
- Phase 4 : pièces justificatives = texte libre (aucun téléversement de fichier) ; rattachement automatique d'un prospect déclaré par téléphone seulement si le numéro est déjà sur un profil ; activités non vérifiées automatiquement (décision : validation manuelle). Écrans à faire.
- Précision à valider : « abonnement actif » = Premium en cours (`premium_until`), y compris un Premium accordé à la main ; une annonce au-delà du quota n'est possible que s'il reste un crédit libre (crédits des abonnements avec annonces incluses, ou crédits d'une formule de publication déjà payée). Un abonné sans crédit libre voit toujours le message de plafond.
- Choix de conception 3B restants non validés : période à partir de la validation, retour dans le quota après la période, crédit gardé si refus.
- Mise à la une = une annonce par achat ; champ vide = comportement d'avant : non validés explicitement.
- La prolongation gratuite existante (30 jours) s'applique aussi aux annonces payées ; le texte du formulaire annonce « 45 jours sans date de fin » même pour une annonce payée.
- Constaté, non modifié : le plafond ne compte pas les annonces programmées et n'est pas revérifié au renvoi ou à la prolongation ; deux envois simultanés peuvent passer sur la dernière place gratuite.
- Paiement des commandes en XOF seulement. Abonnements : avantages agences (§5.2) et états « Suspendu », « Résilié », « Expirant prochainement » non gérés. Emplacements de sponsoring (§6.2) non gérés.
- Antérieurs : écran des contacts centralisés absent ; `retention.js` contre « aucune suppression définitive » ; `docs/EXPIRATIONS_ANNONCES.md` §6 ; `docs/` des écarts d'annonces expirées (PR #29).

## 5. Prochaine tâche exacte
Phase 4, écrans :
1. Owner Center → Gestion économique → « Apporteurs » (`public/js/owner/v-economy.js`) : réglages (validité, règlement), barème (montant, activation confirmée), inscriptions (valider/refuser/suspendre/rétablir avec motif), commissions (valider/bloquer/refuser), contestations.
2. Site : page `#/apporteur` (inscription avec règlement, puis espace §14.7 : code, lien, compteurs, commissions, déclarer un prospect ou une activité, contester) ; capture de `?ref=` (stockage local, envoi `referralCode` à l'inscription).
3. `npm run stamp-sw`, tests, recette navigateur (ordinateur, mobile, clair/sombre).

## 6. Fichiers que le prochain agent doit consulter
1. Cette fiche.
2. `docs/CAHIER_APPORTEURS.md` ; `ARCHITECTURE_MONETISATION.md` §12.
3. `server/services/referrals.js` (API) ; `public/js/owner/v-economy.js` et `public/js/pages/formules.js` (modèles d'écrans).

## 7. Instructions au prochain agent
- Avant toute modification, vérifier les fichiers de suivi et les mises à jour des autres (`git fetch`, `main` et la branche). Mettre cette fiche à jour à chaque tâche.
- Toujours lire `migrations/` avant de nommer une migration. Prochaine migration libre : 105. Retours arrière du plus récent au plus ancien : 104, 103, 102, 101, 100, 099, 098, 097.
- Rien sur `main`, la base de production ou Render sans autorisation. Ne pas résoudre un conflit dans l'éditeur web GitHub.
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

## 4. Points ouverts / décisions à confirmer par le propriétaire
- Texte du règlement des apporteurs (version, contenu) et pièces justificatives de l'inscription (téléversement) : à fournir / à décider.
- Permissions du programme (consulter, valider un partenaire, valider une commission, gérer les barèmes) : noms à définir avec le système existant `economie.*`.
- Précision de la Phase 3B encore à valider : « abonnement actif » = Premium en cours, y compris accordé à la main. Autres points 3B restants : période à partir de la validation, retour dans le quota après la période, crédit gardé si refus ; mise à la une = une annonce par achat.
- Constat non modifié : le plafond ne compte pas les annonces programmées ; deux envois simultanés peuvent passer sur la dernière place gratuite ; paiements en XOF seulement ; abonnements : avantages agences (§5.2) et états suspendu/résilié/expirant non gérés ; sponsoring par emplacement (§6.2) non géré.
- Antérieurs : écran des contacts centralisés absent ; `retention.js` contre « aucune suppression définitive » ; `docs/EXPIRATIONS_ANNONCES.md` §6.
- Branches anciennes à supprimer par le propriétaire : `feature/publication-payante`, `feature/abonnement-ouvre-publication`, `feature/economie-phase-2`.

## 5. Prochaine tâche exacte
1. Ouvrir une PR de `feature/apporteurs-socle` vers `main` pour lancer GitHub Actions ; si ça échoue, lire le journal du job `test` et corriger.
2. Phase 4, étape 2 (voir `docs/PHASE_4_APPORTEURS.md`) : service `server/services/referral.js` + routes, catégorie `PARTNER` dans `monetization.categoriesOf`, tests PostgreSQL. Avant de coder : lire `server/services/index.js`, `server/app.js`, `server/lib/permissions*`, `advertiser-applications.js`.
3. Fusionner d'abord la PR #35 (propriétaire).

## 6. Fichiers que le prochain agent doit consulter
1. Cette fiche.
2. `docs/PHASE_4_APPORTEURS.md` ; `server/lib/referral-rules.js` ; `migrations/104_apporteurs.sql`.
3. `SUIVI_EXECUTION.md` — tableau « Système économique » ; `ARCHITECTURE_MONETISATION.md` — §9 à §11.

## 7. Instructions au prochain agent
- Avant toute modification, vérifier les fichiers de suivi et les mises à jour des autres (`main`, PR ouvertes, branches). Mettre cette fiche à jour à chaque tâche.
- Si cette branche et la PR #35 touchent la fiche : une fois `main` mis à jour, fusionner `main` dans la branche avec l'outil de mise à jour de branche, puis réécrire la fiche en conservant le contenu des deux ; ne pas résoudre dans l'éditeur web GitHub.
- Toujours lire `migrations/` avant de nommer une migration. Prochaine migration libre : 105. Retours arrière du plus récent au plus ancien : 104, 103, 102, 101, 100, 099, 098, 097.
- Rien sur `main`, la base de production ou Render sans autorisation.
main
- Après toute modification de `public/` : `npm run stamp-sw` puis `stamp-sw:check`.
- Toute monétisation reste désactivée par défaut. Ne jamais présenter un paiement d'essai comme réel. Distinguer tests réussis, échoués, non exécutés.
- Questions au propriétaire : toujours sous forme de formulaire à choix avec des réponses suggérées.
