# ÉTAT DE REPRISE AGENT — IKA SÔ

Démarrage d'un agent : `AI_CONTROL/00_START_HERE.md` (ordre de lecture, verrou, statuts). Le verrou de tâche est `AI_CONTROL/03_TASKS/CURRENT_TASK.md`.

**Objectif :** [main/CAHIER D'ORDONNANCE TECHNIQUE_Refonte complète du système économique, commercial et financier](https://github.com/bkontao-crypto/Ika-so/blob/main/CAHIER%20D'ORDONNANCE%20TECHNIQUE_Refonte%20complète%20du%20système%20économique%2C%20commercial%20et%20financier)


## CORRECTION — 29/11/2026, 18 h 40 UTC (TASK-005, lue sur GitHub)
Cette section prime sur les sections « 0 » ci-dessous quand elles se contredisent. Les textes d'origine sont conservés plus bas, sans suppression.
- **Fusionnées (historique des PR, vérifié)** : PR n°39 (contacts centralisés) à 15h06 ; PR n°41 (serveur des apporteurs) à 14h51 ; PR n°42 (test abonné Premium) à 15h10 ; PR n°43 (écarts des annonces expirées, lot 2) à 15h25 ; **PR n°44 (écrans des apporteurs, branche des écrans) à 15h47** ; PR n°45 (activation du système AI_CONTROL) à 18h28. Les PR n°36 et n°37 sont fermées sans fusion (décision du propriétaire : garder le socle de la PR n°38).
- Les deux phrases ci-dessous « non fusionnée » et « ouvrir la PR de la branche des écrans » ne sont donc plus d'actualité. Les écrans de l'étape 4 sont sur la branche principale. Vérification après fusion et déploiement : non faite.
- La PR n°40 n'a pas été relue par TASK-005 : état à confirmer dans l'historique.
- Prochaine migration libre : 106 selon les sections ci-dessous, **non revérifiée** (le dossier des migrations n'a pas été relu). La revérifier avant usage.
- **Prochaine tâche de développement** : Phase 5 (journal financier, portefeuilles, retraits, paiement des commissions), après les décisions du propriétaire. Aucune tâche de code n'est autorisée aujourd'hui.
- Fiche distincte : `ETAT_REPRISE_AGENT (Correction des ecarts des annonces expired).md` suit uniquement la fonctionnalité des annonces expirées. Son en-tête dit que la PR du lot 2 est « à ouvrir » alors qu'elle est fusionnée (PR n°43). Elle est conservée telle quelle. Sort à décider par le propriétaire : garder, ajouter un renvoi, ou l'archiver.
- Anomalie de forme connue : plusieurs sections « 0 » empilées. Le nettoyage est volontairement différé : il demande l'accord du propriétaire et le contenu de chaque côté doit être conservé.


## 0. DERNIÈRE INTERVENTION — 29/11/2026, vers 16 h (Africa/Bamako = UTC)
- **Phase 4, étape 4 (écrans) faite** sur `feature/apporteurs-ecrans` (depuis `main` `47dc675`), non fusionnée, sans migration. Prochaine migration libre : toujours **106**.
- Owner Center → Gestion économique → « Apporteurs d'affaires » (`public/js/owner/v-economy.js`, `referralView` ; entrée et vue dans `public/js/owner/main.js`) : réglages, barèmes, inscriptions, commissions, contestations, selon l'API de `main`.
- Site : `#/apporteur` (`public/js/pages/apporteur.js`) ; lien `/?ref=CODE` gardé dans le navigateur (`public/js/core/referral-link.js`, appelé par `app.js`) et envoyé par `login.js` à l'inscription (le serveur décide seul). Plan du site S48 (`docs/etape-1/sitemap.json`), `/apporteur` dans `PAGE_PATHS`.
- Vérifié : `npm test` 716/716 (PostgreSQL 16 local), `stamp-sw:check` à jour, recette navigateur réussie (inscription → validation dans l'Owner Center → code → lien → inscription du prospect → 1 dossier en cours ; mobile sombre sans débordement ; 0 erreur console). Non exécuté : GitHub Actions, production.
- Ma branche `feature/apporteurs-affaires` (ancienne PR #37) est **écartée** selon la décision du propriétaire ; rien n'en est repris sauf la mise en page de l'écran Owner Center, adaptée à l'API de `main`.
- À décider par le propriétaire : où placer le lien vers `#/apporteur` (aucune entrée de menu ajoutée) ; inscription via Google : pas de capture automatique du lien (le prospect peut saisir le code sur `#/apporteur`).
- **Prochaine tâche** : sur demande du propriétaire, ouvrir la PR `feature/apporteurs-ecrans` → `main` et vérifier GitHub Actions ; ensuite Phase 5 (journal financier, portefeuilles, retraits, paiement des commissions) après ses décisions.

## 0. À LIRE EN PREMIER — 29/11/2026, vers 12 h (Africa/Bamako = UTC)
- **ALERTE : ne pas fusionner la PR #37 en l'état.** Elle ajoute `104_apporteurs_affaires.sql` alors que `main` a déjà `104_apporteurs.sql` (PR #38). Quatre tables ont le même nom (`ika_referral_partners`, `_attributions`, `_commissions`, `_events`). Avec `create table if not exists`, la seconde création serait ignorée sans erreur. Deux agents ont fait la Phase 4 en parallèle : le propriétaire doit choisir la base à garder avant tout nouveau code apporteurs.
- Branche `fix/formules-defauts` (depuis `main` `e8f3556`), non fusionnée, sans migration : (A) les crédits non utilisés d'un abonnement terminé ne comptent plus ; (B) commande trop grande refusée avant paiement. Fichiers : `server/services/{orders,publication-credits}.js`, `test/formules-defauts-pg.test.js`, docs.
- PR #40 ouverte vers `main` à la demande du propriétaire (29/11, 11 h 55) ; GitHub Actions : 2 contrôles `test` réussis sur `ca369af`. Non fusionnée.
- **Ajout à la PR #40 : correctif d'un défaut de `main`** — le webhook de remboursement d'une commande répondait 500 et la commande restait « payée » avec son service actif. Corrigé et testé (700/700 en local ; 2 contrôles GitHub `test` réussis avec ce correctif, 29/11 12 h 07). À fusionner en priorité.
- **DÉCISION du propriétaire (29/11, formulaire) : garder le socle apporteurs de `main` (PR #38, migration 104).** La PR #37 ne doit pas être fusionnée (sa fermeture n'a pas été demandée).
- **Fait sur `feature/apporteurs-serveur`** (contient la PR #40, à fusionner après elle) : étapes 2 et 3 de `docs/PHASE_4_APPORTEURS.md` (service, routes, catégorie Partenaire, code à l'inscription, commissions, contestations, **migration 105**). `npm test` 701/701 sur PostgreSQL 16 local, `stamp-sw:check` à jour. Non exécuté : navigateur, production, fournisseur réel.
- **Prochaine tâche (à lancer sur demande du propriétaire) : étape 4, les écrans** (Owner Center « Apporteurs » dont la saisie du règlement et des barèmes ; espace apporteur ; capture de `?ref=CODE` à l'inscription). Ajouter toute nouvelle page à `PAGE_PATHS` et au plan du site.
- **Prochaine migration libre : 106.** Retours arrière du plus récent au plus ancien : 105, 104, 103, 102, 101, 100, 099, 098, 097.
- **DÉCISION (29/11, formulaire) : validité d'une attribution = 30 jours par défaut** (déjà la valeur du code ; la mention « 90 jours » de la PR #37 est écartée).
- **PR #41 ouverte** (`feature/apporteurs-serveur` → `main`) à la demande du propriétaire ; à fusionner APRÈS la PR #40. Non fusionnée. GitHub Actions : 2 contrôles `test` réussis (29/11, 12 h 22, sur le commit qui précède cette note). Les écrans (étape 4) ne sont pas commencés : le propriétaire a seulement demandé la PR.
- À confirmer par le propriétaire : texte du règlement ; pièces justificatives ; barème appliqué (pays de l'apporteur pour un propriétaire, de la commande pour une agence).
- Vérifications locales (PostgreSQL 16) : `main` 699/699 (première exécution locale du socle 104) ; branche 700/700 ; retour arrière 104 puis réapplication OK ; `stamp-sw:check` à jour. Non exécuté : navigateur, production.
- À décider : un crédit d'abonnement UTILISÉ garde sa durée entière depuis la validation (il peut dépasser la fin de l'abonnement) et n'est pas rendu si l'annonce est retirée. Constaté dans le code, non modifié.
- Doublon évité : une seconde version des annonces par formule (non envoyée) est abandonnée au profit de celle de `main` (PR #30 et #31).
- PR ouvertes au moment de cette note : #36, #37, #39. La suite ci-dessous est la fiche précédente (socle apporteurs), conservée.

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
- Toujours lire `migrations/` avant de nommer une migration. Prochaine migration libre : 106 (voir la section 0). Retours arrière du plus récent au plus ancien : 105, 104, 103, 102, 101, 100, 099, 098, 097.
- Rien sur `main`, la base de production ou Render sans autorisation.
- Après toute modification de `public/` : `npm run stamp-sw` puis `stamp-sw:check`.
- Toute monétisation reste désactivée par défaut. Ne jamais présenter un paiement d'essai comme réel. Distinguer tests réussis, échoués, non exécutés.
- Questions au propriétaire : toujours sous forme de formulaire à choix avec des réponses suggérées.
