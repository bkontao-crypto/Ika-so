# ÉTAT DE REPRISE — Correction des écarts des annonces expirées

- Créé le : 29 novembre 2026
- Dernière mise à jour : 29 novembre 2026 — E3 en cours (engagement corrigé, file-storage sans objet)
- Branche de suivi : `fix/ecarts-annonces-expirees` (issue de `main` au commit `9d12aa9` ; non fusionnée ; à resynchroniser avec `main` avant toute PR)
- Fonctionnalité suivie : durées de publication et annonces expirées (cahier du 27/11/2026), déjà fusionnée dans `main` par la PR n°21 (28/11/2026 à 20:57)
- Statut général : en cours — E1 et E2 réalisés non vérifiés, E3 en cours (3 fichiers traités sur 12), 7 écarts à faire, 1 bloqué ; 2 décisions du propriétaire en attente

## 0. Règles de ce fichier

- Ce fichier est **distinct** de `ETAT_REPRISE_AGENT.md`, qu'un autre agent met à jour en continu pour une autre fonctionnalité. **Ne pas modifier `ETAT_REPRISE_AGENT.md` pour ce suivi.**
- Il est mis à jour **à chaque correction** : statut de l'écart, fichiers touchés, vérification réellement exécutée, commit.
- Statuts : **À FAIRE**, **EN COURS**, **RÉALISÉ NON VÉRIFIÉ**, **TERMINÉ ET VÉRIFIÉ**, **BLOQUÉ** (décision attendue).
- Ne passer un écart à TERMINÉ ET VÉRIFIÉ qu'après une preuve citée (test exécuté, requête, lecture du code après changement).
- Vérifier le code avant de confirmer (consigne du propriétaire). Distinguer : lu dans le code, exécuté, non vérifié.
- Aucune fusion dans `main`, aucune base de production, aucun déploiement sans autorisation explicite du propriétaire.
- Réponses en français, concises.

## 1. Référence de la fonctionnalité (déjà dans `main`)

- Migration : `migrations/099_expiration_annonces.sql` ; retour arrière : `scripts/rollback/099_expiration_annonces_down.sql`
- Règles : `server/lib/expiry.js` ; service : `server/services/listing-expiry.js` ; routes : `server/routes/expirations.js` (montées dans `server/app.js`) ; tâche : `server/index.js`
- Modifiés : `server/services/moderation.js`, `server/services/listings.js`
- Interfaces : `public/js/components/expiry-alert.js`, `public/js/pages/account.js`, `public/js/pages/publish.js`, `public/js/app.js`, `public/js/owner/v-expirations.js`, `public/js/owner/main.js`
- Tests : `test/expiry-rules.test.js`, `test/listing-expiry.test.js`, `test/listing-expiry-pg.test.js` (PostgreSQL réel, ignoré sans `DATABASE_URL_TEST`)
- Documentation : `docs/EXPIRATIONS_ANNONCES.md`

## 2. Décisions du propriétaire en attente

| Réf. | Décision | Effet tant qu'elle manque |
|---|---|---|
| D1 | `server/lib/retention.js` : exclure `EXPIRED` et `ARCHIVED` de la purge à 12 mois, ou la garder à la demande seulement ? | La commande manuelle `--apply --confirm=PURGER` peut supprimer des annonces archivées, contraire à « aucune suppression définitive » |
| D2 | Plafond de la durée initiale d'une annonce (avant mise en ligne) : oui (valeur ?) ou non ? | Un propriétaire peut choisir une date de fin très lointaine avant la modération |

## 3. Écarts

| Réf. | Cahier | Écart constaté (preuve) | Action de correction | Fichiers | Statut |
|---|---|---|---|---|---|
| E1 | §7, §13 | `discover.js` (carte d'une annonce republiée, contrôle de republication) filtrait sur `status = 'PUBLISHED'` sans `expires_at` : visible jusqu'à ~1 min après l'échéance (lu le 29/11) | Condition `(expires_at is null or expires_at > now())` ajoutée aux 2 requêtes | `server/services/discover.js` | RÉALISÉ NON VÉRIFIÉ |
| E2 | §7, §13 | `geo.js` `getPublic` filtrait sur le statut seul : même délai (lu le 29/11) | Même condition ajoutée | `server/services/geo.js` | RÉALISÉ NON VÉRIFIÉ |
| E3 | §7, §13 | Services filtrant `PUBLISHED` : voir le détail ci-dessous | Lire chacun ; corriger ou consigner « sans objet » avec preuve | voir détail | EN COURS |
| E4 | §11 | La création de l'annonce n'est pas dans `ika_listing_events` (reste dans `ika_audit`, action `LISTING_SUBMIT`) ; la validation par la modération non plus | Ajouter les événements création, validation et refus à l'historique | `server/services/listings.js`, `server/services/moderation.js` | À FAIRE |
| E5 | §9 | Filtre « type de bien » du tableau Superadmin écrit en dur (Terrain, Maison, Appartement, Studio) ; la migration 052 laisse supposer « Commercial » et « Bureau » (non lu dans le code) | Lire `CATEGORIES` dans `server/lib/rules.js` et l'utiliser | `public/js/owner/v-expirations.js` | À FAIRE |
| E6 | §10 | « Archivée automatiquement » non distinguée dans « Mes annonces » (la carte annonce ne porte pas `archived_mode`) | Exposer le mode d'archivage dans la carte propriétaire et l'afficher | `server/services/cards.js`, `public/js/pages/account.js` | À FAIRE |
| E7 | §2 | Une annonce `SCHEDULED` n'est pas modifiable (`listings.update` refuse ce statut) : ses dates ne se changent pas | Autoriser les dates d'une annonce programmée (écran ou route dédiée) | `server/services/listings.js`, `public/js/pages/account.js` | À FAIRE |
| E8 | §2 | Annonces déjà publiées : la modération leur avait donné `validation + 45 jours` ; celles échues passeront en `EXPIRED` au premier passage de la tâche et seront archivées 30 jours plus tard | Simuler sur une copie de la base (nombre d'annonces concernées) et faire valider par le propriétaire avant déploiement | requête de contrôle | À FAIRE |
| E9 | §14 | Parcours mobile et ordinateur, fenêtre d'alerte réelle, redémarrage serveur réel, « autre propriétaire refusé » sur PostgreSQL : non exécutés | Recette selon `docs/EXPIRATIONS_ANNONCES.md` §7 ; ajouter le cas « autre propriétaire » au test PostgreSQL | `test/listing-expiry-pg.test.js` | À FAIRE |
| E10 | §16 | `CAHIER_DES_CHARGES.md` et `ARCHITECTURE_TECHNIQUE.md` non mis à jour avec la fonctionnalité | Ajouter une section courte dans chacun | les deux fichiers racine | À FAIRE |
| E11 | §16 | `ETAT_REPRISE_AGENT.md` : la fusion de la PR n°21 y a inséré mon texte avec des lignes parasites, supprimé « Ordre de lecture » et « Consignes permanentes », et écrit « non fusionnée ». État actuel non relu | Relire le fichier sur `main` ; **à corriger seulement avec l'accord du propriétaire et en coordination avec l'autre agent** | `ETAT_REPRISE_AGENT.md`, `SUIVI_EXECUTION.md`, `docs/EXPIRATIONS_ANNONCES.md` (mentions « non fusionnée », numéro 097) | BLOQUÉ (accord requis) |

### Détail E3 — un service à la fois

| Service | Constat (lu le 29/11) | Décision | Statut |
|---|---|---|---|
| `engagement.js` | `flushDigests` filtre déjà `expires_at` ; `onPublished` n'est appelé qu'à la mise en ligne ; **`listingForThread`** (message à l'annonceur et demande de visite) filtrait sur le statut seul | Condition d'échéance ajoutée (404 si l'annonce est échue) | RÉALISÉ NON VÉRIFIÉ |
| `server/lib/file-storage.js` | `PUBLIC_LISTING` contient déjà `(l.expires_at is null or l.expires_at > now())` pour les images publiques | Sans objet | TERMINÉ (lu, aucun changement) |
| `discover.js`, `geo.js` | voir E1, E2 | — | RÉALISÉ NON VÉRIFIÉ |
| `social.js` | non lu | — | À FAIRE |
| `trust.js` | non lu | — | À FAIRE |
| `reviews.js` | non lu | — | À FAIRE |
| `advertiser-center.js` | non lu | — | À FAIRE |
| `user-center.js` | non lu | — | À FAIRE |
| `premium-requests.js` | non lu | — | À FAIRE |
| `owner-center.js` | non lu | — | À FAIRE |
| `rule-exceptions.js` | non lu | — | À FAIRE |
| `stats.js` | filtre `expires_at` vu lors du premier audit, non relu | — | À FAIRE |

## 4. Points à confirmer

- Le test PostgreSQL de la CI s'exécute-t-il vraiment (et non ignoré) ? Le détail du journal de la CI n'a pas été consulté.
- Aucune CI ne tourne sur cette branche sans Pull Request : E1, E2 et E3 ne sont vérifiés par aucune exécution.
- `main` continue d'avancer (autre agent) : avant la PR, fusionner `main` dans la branche. `engagement.js` a pu changer sur `main` (planning des visites) : conflit possible, à résoudre en conservant les deux changements.

## 5. Journal des corrections

| Date | Écart | Action | Fichiers | Vérification exécutée | Commit |
|---|---|---|---|---|---|
| 29/11/2026 | — | Création du fichier de suivi | ce fichier | Aucune (documentaire) | `c9ed994` |
| 29/11/2026 | E1 | Condition `expires_at` dans la carte de republication et le contrôle de republication de Découvrir | `server/services/discover.js` | Lecture du fichier avant et après ; `test/discover.test.js` lu : ne touche pas ces requêtes ; **aucun test exécuté** | `7266e60` |
| 29/11/2026 | E2 | Condition `expires_at` dans `getPublic` | `server/services/geo.js` | Lecture avant et après ; **aucun test exécuté** | `ba46fa4` |
| 29/11/2026 | E1, E2 | Test ajouté (base factice) | `test/annonces-expirees-ecarts.test.js` | **Non exécuté** (dépend de fichiers du dépôt non clonés) ; à lancer en CI ou en local : `node --test test/annonces-expirees-ecarts.test.js` | `00f3a39` |
| 29/11/2026 | E3 (engagement) | `listingForThread` refuse une annonce échue (message, demande de visite) | `server/services/engagement.js` | Lecture avant et après ; aucun test exécuté ; tests existants sur `engagement` non relus (les lignes de test sans `expires_at` restent acceptées) | `ef2e720` |
| 29/11/2026 | E3 (file-storage) | Lecture : déjà conforme | — | Lecture du fichier | — |

## 6. Prochaine tâche exacte

**E3**, suite : lire un par un `social.js`, `trust.js`, `reviews.js`, `advertiser-center.js`, `user-center.js`, `premium-requests.js`, `owner-center.js`, `rule-exceptions.js`, `stats.js` ; pour chaque requête qui expose une annonce au public ou accepte une action sur une annonce « disponible », ajouter la condition d'échéance ou consigner « sans objet » avec la ligne lue. Mettre à jour le détail E3 et le journal après chaque service. Ensuite : ajouter au test `test/annonces-expirees-ecarts.test.js` un cas pour `engagement.js` ; fusionner `main` dans la branche ; ouvrir la PR (avec l'accord du propriétaire) pour exécuter la CI.

## 7. Fichiers à consulter par le prochain agent

1. Ce fichier — lire en premier.
2. `docs/EXPIRATIONS_ANNONCES.md` — conception, retour arrière, recette.
3. `server/services/listing-expiry.js` et `migrations/099_expiration_annonces.sql`.
4. Le service ciblé par l'écart en cours.
5. `CAHIER_DES_CHARGES.md` (section expirations, une fois ajoutée) et la spécification du 27/11/2026 pour les numéros de paragraphe (§).

## 8. Instructions au prochain agent

- Travailler sur la branche `fix/ecarts-annonces-expirees` ou une branche dédiée par lot ; ne rien pousser sur `main`.
- Un écart à la fois : corriger, tester, puis mettre à jour ce fichier (statut, fichiers, vérification, commit) dans le même lot.
- Ne pas toucher `ETAT_REPRISE_AGENT.md` sans accord du propriétaire (autre agent actif).
- Si un test échoue ou n'a pas pu être exécuté, l'écrire tel quel.
