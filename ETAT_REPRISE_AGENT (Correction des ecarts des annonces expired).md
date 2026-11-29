# ÉTAT DE REPRISE — Correction des écarts des annonces expirées

- Créé le : 29 novembre 2026
- Dernière mise à jour : 29 novembre 2026 (création, aucun écart corrigé)
- Branche de suivi : `fix/ecarts-annonces-expirees` (issue de `main` au commit `9d12aa9`)
- Fonctionnalité suivie : durées de publication et annonces expirées (cahier du 27/11/2026), déjà fusionnée dans `main` par la PR n°21 (28/11/2026 à 20:57)
- Statut général : en cours — 11 écarts ouverts, 2 décisions du propriétaire en attente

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

## 3. Écarts ouverts

| Réf. | Cahier | Écart constaté (preuve) | Action de correction | Fichiers probables | Statut |
|---|---|---|---|---|---|
| E1 | §7, §13 | `server/services/discover.js` (carte d'une annonce republiée, contrôle de republication) filtre sur `status = 'PUBLISHED'` sans `expires_at` : visible jusqu'à ~1 min après l'échéance (lu le 29/11) | Ajouter `and (expires_at is null or expires_at > now())` aux 2 requêtes | `server/services/discover.js` | À FAIRE |
| E2 | §7, §13 | `server/services/geo.js` `getPublic` filtre sur le statut seul : même délai (lu le 29/11) | Même condition | `server/services/geo.js` | À FAIRE |
| E3 | §7, §13 | Autres services filtrant `PUBLISHED` **non lus** : `engagement.js`, `social.js`, `trust.js`, `reviews.js`, `advertiser-center.js`, `user-center.js`, `premium-requests.js`, `owner-center.js`, `rule-exceptions.js`, `file-storage.js`, `stats.js` | Lire chacun ; corriger ou consigner « sans objet » avec preuve | voir liste | À FAIRE |
| E4 | §11 | La création de l'annonce n'est pas dans `ika_listing_events` (reste dans `ika_audit`, action `LISTING_SUBMIT`) ; la validation par la modération non plus | Ajouter les événements création et validation (et refus) à l'historique | `server/services/listings.js`, `server/services/moderation.js` | À FAIRE |
| E5 | §9 | Filtre « type de bien » du tableau Superadmin écrit en dur (Terrain, Maison, Appartement, Studio) ; la migration 052 laisse supposer « Commercial » et « Bureau » (non lu dans le code) | Lire `CATEGORIES` dans `server/lib/rules.js` et l'utiliser | `public/js/owner/v-expirations.js` | À FAIRE |
| E6 | §10 | « Archivée automatiquement » non distinguée dans « Mes annonces » (la carte annonce ne porte pas `archived_mode`) | Exposer le mode d'archivage dans la carte propriétaire et l'afficher | `server/services/cards.js`, `public/js/pages/account.js` | À FAIRE |
| E7 | §2 | Une annonce `SCHEDULED` n'est pas modifiable (`listings.update` refuse ce statut) : ses dates ne se changent pas | Autoriser les dates d'une annonce programmée (écran ou route dédiée) | `server/services/listings.js`, `public/js/pages/account.js` | À FAIRE |
| E8 | §2 | Annonces déjà publiées : la modération leur avait donné `validation + 45 jours` ; celles échues passeront en `EXPIRED` au premier passage de la tâche et seront archivées 30 jours plus tard | Simuler sur une copie de la base (nombre d'annonces concernées) et faire valider par le propriétaire avant déploiement | requête de contrôle | À FAIRE |
| E9 | §14 | Parcours mobile et ordinateur, fenêtre d'alerte réelle, redémarrage serveur réel, « autre propriétaire refusé » sur PostgreSQL : non exécutés | Recette selon `docs/EXPIRATIONS_ANNONCES.md` §7 ; ajouter le cas « autre propriétaire » au test PostgreSQL | `test/listing-expiry-pg.test.js` | À FAIRE |
| E10 | §16 | `CAHIER_DES_CHARGES.md` et `ARCHITECTURE_TECHNIQUE.md` non mis à jour avec la fonctionnalité | Ajouter une section courte dans chacun | les deux fichiers racine | À FAIRE |
| E11 | §16 | `ETAT_REPRISE_AGENT.md` : la fusion de la PR n°21 y a inséré mon texte avec des lignes parasites, supprimé « Ordre de lecture » et « Consignes permanentes », et écrit « non fusionnée ». État actuel non relu | Relire le fichier sur `main` ; **à corriger seulement avec l'accord du propriétaire et en coordination avec l'autre agent** | `ETAT_REPRISE_AGENT.md`, `SUIVI_EXECUTION.md`, `docs/EXPIRATIONS_ANNONCES.md` (mentions « non fusionnée », numéro 097) | BLOQUÉ (accord requis) |

## 4. Points à confirmer avant correction

- Le délai d'une minute (E1, E2) est-il acceptable pour le propriétaire, ou la correction est-elle exigée ? Elle est peu risquée (une condition SQL).
- Le test PostgreSQL de la CI s'exécute-t-il vraiment (et non ignoré) ? Le détail du journal de la CI n'a pas été consulté.

## 5. Journal des corrections

| Date | Écart | Action | Fichiers | Vérification exécutée | Commit |
|---|---|---|---|---|---|
| 29/11/2026 | — | Création du fichier de suivi | ce fichier | Aucune (documentaire) | — |

## 6. Prochaine tâche exacte

Après décision D1 et D2 : corriger **E1 et E2** (une condition SQL dans chaque requête), les couvrir par un test, puis mettre à jour la section 3 et la section 5 de ce fichier. Ensuite **E3** (lecture des services restants).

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
