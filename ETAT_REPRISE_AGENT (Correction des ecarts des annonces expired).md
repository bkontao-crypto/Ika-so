# ÉTAT DE REPRISE — Correction des écarts des annonces expirées

- Créé le : 29 novembre 2026
- Dernière mise à jour : 29 novembre 2026, 15 h 30 (UTC) — lot 2 : vérification de l'existant sur `main`, E3 avancé (social corrigé, 7 services lus « sans objet »)
- Branche de suivi courante : `fix/ecarts-annonces-expirees-lot2` (issue de `main` au commit `8bca104` ; PR à ouvrir). L'ancienne branche `fix/ecarts-annonces-expirees` a été fusionnée par la PR n°33 (29/11 à 09:37) : ne plus l'utiliser.
- Fonctionnalité suivie : durées de publication et annonces expirées (cahier du 27/11/2026), dans `main` depuis la PR n°21 (28/11 à 20:57)
- Statut général : en cours — E1, E2 sur `main` (non vérifiés par exécution), E3 en cours, E4 à re-vérifier (code modifié par un autre agent), 1 bloqué ; 2 décisions du propriétaire en attente

## 0. Règles de ce fichier

- Ce fichier est **distinct** de `ETAT_REPRISE_AGENT.md`, qu'un autre agent met à jour en continu pour une autre fonctionnalité. **Ne pas modifier `ETAT_REPRISE_AGENT.md` pour ce suivi.**
- Il est mis à jour **à chaque correction** : statut de l'écart, fichiers touchés, vérification réellement exécutée, commit.
- Statuts : **À FAIRE**, **EN COURS**, **RÉALISÉ NON VÉRIFIÉ**, **TERMINÉ ET VÉRIFIÉ**, **BLOQUÉ** (décision attendue).
- Ne passer un écart à TERMINÉ ET VÉRIFIÉ qu'après une preuve citée (test exécuté, requête, lecture du code après changement).
- **Avant toute correction : vérifier sur `main` (SHA du fichier, contenu) qu'un autre agent ne l'a pas déjà faite ou modifiée.** Consigne du propriétaire du 29/11 : d'autres agents travaillent en parallèle.
- Vérifier le code avant de confirmer (consigne du propriétaire). Distinguer : lu dans le code, exécuté, non vérifié.
- Aucune fusion dans `main`, aucune base de production, aucun déploiement sans autorisation explicite du propriétaire.
- Réponses en français, concises.

## 1. Référence de la fonctionnalité (dans `main`)

- Migration : `migrations/099_expiration_annonces.sql` ; retour arrière : `scripts/rollback/099_expiration_annonces_down.sql`
- Règles : `server/lib/expiry.js` ; service : `server/services/listing-expiry.js` ; routes : `server/routes/expirations.js` (montées dans `server/app.js`) ; tâche : `server/index.js`
- Modifiés : `server/services/moderation.js`, `server/services/listings.js`
- Interfaces : `public/js/components/expiry-alert.js`, `public/js/pages/account.js`, `public/js/pages/publish.js`, `public/js/app.js`, `public/js/owner/v-expirations.js`, `public/js/owner/main.js`
- Tests : `test/expiry-rules.test.js`, `test/listing-expiry.test.js`, `test/listing-expiry-pg.test.js` (PostgreSQL réel, ignoré sans `DATABASE_URL_TEST`), `test/annonces-expirees-ecarts.test.js` (E1, E2)
- Documentation : `docs/EXPIRATIONS_ANNONCES.md`

### Changements d'un autre agent constatés le 29/11 (à prendre en compte)

- Commit `f8fa6da` « Phase 3B : crédits branchés (création, modération, dates) » : `listing-expiry.js` (`setDates` suit les crédits de publication `ika_publication_credits` pour une annonce programmée), `listings.js` et `moderation.js` ont changé depuis mes versions (SHA `a6b0be7` et `8ef5a42` sur `main`).
- Nouveaux services : `contact-central*.js`, `visit-planning.js`, `referral.js`, `orders.js`, `monetization.js`, `economy-activators.js`, `publication-credits.js`, `contact-messages.js`, `activations.js`.
- Conséquence : **E4, E7, E8 doivent être revus à partir des versions actuelles de `main`**, pas de mes anciennes lectures.

## 2. Décisions du propriétaire en attente

| Réf. | Décision | Effet tant qu'elle manque |
|---|---|---|
| D1 | `server/lib/retention.js` : exclure `EXPIRED` et `ARCHIVED` de la purge à 12 mois, ou la garder à la demande seulement ? | La commande manuelle `--apply --confirm=PURGER` peut supprimer des annonces archivées, contraire à « aucune suppression définitive » |
| D2 | Plafond de la durée initiale d'une annonce (avant mise en ligne) : oui (valeur ?) ou non ? | Un propriétaire peut choisir une date de fin très lointaine avant la modération |

## 3. Écarts

| Réf. | Cahier | Écart constaté (preuve) | Action de correction | Fichiers | Statut |
|---|---|---|---|---|---|
| E1 | §7, §13 | `discover.js` : carte de republication et contrôle de republication sans `expires_at` (lu le 29/11) | Condition d'échéance ajoutée aux 2 requêtes | `server/services/discover.js` | RÉALISÉ NON VÉRIFIÉ — sur `main` (PR n°33, SHA `22b9267`) |
| E2 | §7, §13 | `geo.js` `getPublic` sans `expires_at` | Même condition | `server/services/geo.js` | RÉALISÉ NON VÉRIFIÉ — sur `main` (PR n°33, SHA `e362eda`) |
| E3 | §7, §13 | Services filtrant `PUBLISHED` : voir le détail ci-dessous | Lire chacun ; corriger ou consigner « sans objet » avec preuve | voir détail | EN COURS |
| E4 | §11 | La création de l'annonce n'est pas dans `ika_listing_events` (reste dans `ika_audit`) ; la validation par la modération non plus. **`listings.js` et `moderation.js` ont changé sur `main` : relire avant de corriger** | Ajouter les événements création, validation et refus à l'historique | `server/services/listings.js`, `server/services/moderation.js` | À FAIRE (re-vérifier sur `main`) |
| E5 | §9 | Filtre « type de bien » du tableau Superadmin écrit en dur (Terrain, Maison, Appartement, Studio) ; la migration 052 laisse supposer « Commercial » et « Bureau » (non lu dans le code) | Lire `CATEGORIES` dans `server/lib/rules.js` et l'utiliser | `public/js/owner/v-expirations.js` | À FAIRE |
| E6 | §10 | « Archivée automatiquement » non distinguée dans « Mes annonces » (la carte annonce ne porte pas `archived_mode`) | Exposer le mode d'archivage dans la carte propriétaire et l'afficher | `server/services/cards.js`, `public/js/pages/account.js` | À FAIRE |
| E7 | §2 | Une annonce `SCHEDULED` n'est pas modifiable (`listings.update` refuse ce statut) : ses dates ne se changent pas depuis « Modifier ». `setDates` gère déjà `SCHEDULED` côté serveur (et les crédits, ajout d'un autre agent) | Autoriser l'accès au formulaire des dates pour une annonce programmée ; relire `listings.js` sur `main` | `server/services/listings.js`, `public/js/pages/account.js` | À FAIRE (re-vérifier sur `main`) |
| E8 | §2 | Annonces déjà publiées : la modération leur avait donné `validation + 45 jours` ; celles échues passeront en `EXPIRED` au premier passage de la tâche. **Les crédits de publication (autre agent) changent la façon dont la durée est fixée : relire `moderation.js`** | Simuler sur une copie de la base (nombre d'annonces concernées) et faire valider par le propriétaire avant déploiement | requête de contrôle | À FAIRE |
| E9 | §14 | Parcours mobile et ordinateur, fenêtre d'alerte réelle, redémarrage serveur réel, « autre propriétaire refusé » sur PostgreSQL : non exécutés | Recette selon `docs/EXPIRATIONS_ANNONCES.md` §7 ; ajouter le cas « autre propriétaire » au test PostgreSQL | `test/listing-expiry-pg.test.js` | À FAIRE |
| E10 | §16 | `CAHIER_DES_CHARGES.md` et `ARCHITECTURE_TECHNIQUE.md` non mis à jour avec la fonctionnalité (`ARCHITECTURE_MONETISATION.md` et `AUDIT_SYSTEME_ECONOMIQUE.md` existent depuis, à relire pour éviter les doublons) | Ajouter une section courte dans chacun | les deux fichiers racine | À FAIRE |
| E11 | §16 | `ETAT_REPRISE_AGENT.md` : la fusion de la PR n°21 y a inséré mon texte avec des lignes parasites et supprimé des sections. **État actuel sur `main` non relu** (SHA `c9ca6da`) | Relire le fichier sur `main` ; **à corriger seulement avec l'accord du propriétaire et en coordination avec l'autre agent** | `ETAT_REPRISE_AGENT.md`, `SUIVI_EXECUTION.md`, `docs/EXPIRATIONS_ANNONCES.md` | BLOQUÉ (accord requis) |

### Détail E3 — un service à la fois (lu sur `main` au commit `8bca104`)

| Service | Constat | Décision | Statut |
|---|---|---|---|
| `engagement.js` | `listingForThread` (message, demande de visite) sans échéance | Condition ajoutée | RÉALISÉ NON VÉRIFIÉ — sur `main` (PR n°33, SHA `0db614e`) |
| `social.js` | `SQL.LISTING` (j'aime, commentaire sur une annonce) sans échéance ; SHA `c4a5fd2` sur `main` : **non corrigé par un autre agent** | Condition ajoutée sur la branche lot 2 | RÉALISÉ NON VÉRIFIÉ — branche lot 2 (commit `f856746`), PR à ouvrir |
| `discover.js`, `geo.js` | voir E1, E2 | — | voir E1, E2 |
| `server/lib/file-storage.js` | `PUBLIC_LISTING` contient déjà l'échéance | Sans objet | TERMINÉ (lu) |
| `reviews.js` | constante `LIVE` contient l'échéance (profil public, annonces) | Sans objet | TERMINÉ (lu) |
| `advertiser-center.js` | `LIVE` contient l'échéance (annuaire) ; tableaux de bord privés du titulaire (compteur « en ligne » basé sur le statut seul : privé, ≤ 1 min d'écart) | Sans objet | TERMINÉ (lu) |
| `premium-requests.js` | `isCertified` et la file équipe contiennent déjà l'échéance | Sans objet | TERMINÉ (lu) |
| `rule-exceptions.js` | `LIVE` contient l'échéance | Sans objet | TERMINÉ (lu) |
| `trust.js` | seul usage public sans objet : comparables de prix pour des alertes réservées à l'équipe | Sans objet | TERMINÉ (lu) |
| `user-center.js` | annuaire des comptes pour l'équipe (compteur « publiées » basé sur le statut) | Sans objet (équipe) | TERMINÉ (lu) |
| `stats.js` | `publicSponsored` (public) contient déjà l'échéance ; le reste est réservé à l'équipe | Sans objet | TERMINÉ (lu) |
| `contact-central.js` | enveloppe de `listings.recordContact`, qui filtre déjà l'échéance | Sans objet | TERMINÉ (lu) |
| `contact-central-listing.js` | réglage réservé à l'équipe | Sans objet | TERMINÉ (lu) |
| `visit-planning.js` | agit sur des demandes de visite existantes entre deux personnes | Sans objet | TERMINÉ (lu) |
| `owner-center.js` | non lu (réservé à l'équipe) | — | À FAIRE |
| `contact-central-desk.js`, `contact-central-visits.js`, `contact-messages.js` | non lus | — | À FAIRE |
| `referral.js`, `orders.js`, `monetization.js`, `economy-activators.js`, `publication-credits.js`, `activations.js` | non lus (nouveaux, autre agent) ; `publication-credits.js` touche aux dates d'annonce | — | À FAIRE |

## 4. Points à confirmer

- Le test PostgreSQL de la CI s'exécute-t-il vraiment (et non ignoré) ? Le détail du journal de la CI n'a pas été consulté.
- Les corrections E1, E2, E3 ne sont vérifiées par aucune exécution : la CI de la PR n°33 a réussi (statut « test » vert), sans que j'aie vu si `test/annonces-expirees-ecarts.test.js` y a tourné.
- Les crédits de publication (autre agent) peuvent fixer la fin de période : à vérifier avec E8 pour ne pas contredire « 30 jours au plus » à la prolongation.

## 5. Journal des corrections

| Date | Écart | Action | Fichiers | Vérification exécutée | Commit |
|---|---|---|---|---|---|
| 29/11/2026 | — | Création du fichier de suivi | ce fichier | Aucune (documentaire) | `c9ed994` |
| 29/11/2026 | E1 | Condition `expires_at` dans la carte de republication et le contrôle de republication de Découvrir | `server/services/discover.js` | Lecture avant et après ; `test/discover.test.js` lu : ne touche pas ces requêtes ; aucun test exécuté | `7266e60` (fusionné, PR n°33) |
| 29/11/2026 | E2 | Condition `expires_at` dans `getPublic` | `server/services/geo.js` | Lecture avant et après ; aucun test exécuté | `ba46fa4` (fusionné) |
| 29/11/2026 | E1, E2 | Test ajouté (base factice) | `test/annonces-expirees-ecarts.test.js` | Non exécuté par moi ; CI de la PR n°33 verte (détail non consulté) | `00f3a39` (fusionné) |
| 29/11/2026 | E3 (engagement) | `listingForThread` refuse une annonce échue | `server/services/engagement.js` | Lecture avant et après ; aucun test exécuté | `ef2e720` (fusionné) |
| 29/11/2026 | E3 (file-storage) | Lecture : déjà conforme | — | Lecture du fichier | — |
| 29/11/2026 | — | Vérification de l'existant sur `main` après la pause : PR n°33 fusionnée à 09:37 (donc sans le commit `social.js`), SHA des services comparés, nouveaux services et changements d'un autre agent relevés | — | Lecture (liste des commits, SHA, fichiers) | — |
| 29/11/2026 | E3 (social) | `SQL.LISTING` refuse une annonce échue (j'aime, commentaire) ; repris depuis `main`, car le commit précédent est arrivé après la fusion | `server/services/social.js` | Lecture avant (SHA `c4a5fd2` identique sur `main`) et après ; aucun test exécuté | `f856746` |
| 29/11/2026 | E3 | Lecture, « sans objet » : reviews, advertiser-center, premium-requests, rule-exceptions, trust, user-center, stats, contact-central, contact-central-listing, visit-planning | — | Lecture des fichiers sur `main` | ce commit |

## 6. Prochaine tâche exacte

1. Ajouter à `test/annonces-expirees-ecarts.test.js` des cas pour `engagement.js` (`listingForThread`) et `social.js` (`toggleLike` sur une annonce échue), puis demander l'exécution (CI via PR ou `node --test`).
2. **E3 (reste)** : lire `owner-center.js`, `contact-central-desk.js`, `contact-central-visits.js`, `contact-messages.js`, `referral.js`, `orders.js`, `monetization.js`, `economy-activators.js`, `publication-credits.js`, `activations.js` ; corriger ou consigner « sans objet » avec la ligne lue.
3. **E4** : relire `listings.js` et `moderation.js` sur `main` ; ajouter les événements création, validation, refus à `ika_listing_events` seulement s'ils n'y sont pas déjà.
4. Ouvrir une PR pour la branche lot 2 (accord du propriétaire).

## 7. Fichiers à consulter par le prochain agent

1. Ce fichier — lire en premier.
2. `docs/EXPIRATIONS_ANNONCES.md` — conception, retour arrière, recette.
3. `server/services/listing-expiry.js` (version de `main`) et `migrations/099_expiration_annonces.sql`.
4. Le service ciblé par l'écart en cours (toujours relu sur `main` avant d'agir).
5. `CAHIER_DES_CHARGES.md` (section expirations, une fois ajoutée) et la spécification du 27/11/2026 pour les numéros de paragraphe (§).

## 8. Instructions au prochain agent

- Travailler sur la branche `fix/ecarts-annonces-expirees-lot2` ou une nouvelle branche issue de `main` ; ne rien pousser sur `main`.
- **Vérifier d'abord sur `main` qu'un autre agent n'a pas déjà fait le travail** (SHA du fichier, liste des commits, lecture).
- Un écart à la fois : corriger, tester, puis mettre à jour ce fichier (statut, fichiers, vérification, commit) dans le même lot.
- Ne pas toucher `ETAT_REPRISE_AGENT.md` sans accord du propriétaire (autre agent actif).
- Si un test échoue ou n'a pas pu être exécuté, l'écrire tel quel.
