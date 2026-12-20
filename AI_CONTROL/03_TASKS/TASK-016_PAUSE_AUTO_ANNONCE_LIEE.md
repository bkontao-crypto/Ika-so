# TASK-016 — Pause automatique du sponsoring selon l'état de l'annonce liée

## Décision métier du propriétaire — 2 décembre 2026

Option A confirmée :
- Une annonce liée expirée entraîne la mise en pause automatique de la campagne payée.
- Le temps contractuel est gelé pendant cette pause.
- Après renouvellement, la campagne reprend automatiquement uniquement si l'annonce est de nouveau publiée, visible et non expirée ; la durée exacte de pause est ajoutée à `ends_at`.
- Décision historique du 2 décembre 2026 : une annonce masquée ou suspendue par modération entraînait une pause distincte soumise à validation Superadmin. Cette exception a été explicitement remplacée le 20 décembre 2026 (voir la décision complémentaire ci-dessous).
- Aucune compensation ni aucun remboursement automatique n'est créé par cette règle.

## Implémentation préparée

- Migration additive 116 : cause de pause `MANUAL`, `LISTING_EXPIRED` ou `LISTING_REVIEW`, plus journal technique des transitions automatiques.
- Le cycle existant `listingExpiry.runDue()`, exécuté périodiquement, détecte les campagnes payées actives dont l'annonce n'est plus diffusable.
- Les campagnes arrêtées pour expiration reprennent automatiquement après renouvellement de l'annonce.
- Comportement historique : les campagnes arrêtées pour modération restaient en pause et leur reprise manuelle via `setCampaignStatus(ACTIVE)` exigeait SUPERADMIN. Le cycle automatique prend désormais en charge leur reprise après rétablissement publiable ; le contrôle SUPERADMIN reste applicable aux reprises manuelles.
- Les pauses manuelles restent indépendantes et ne sont pas reprises par le mécanisme automatique.
- Tests PostgreSQL : pause sur expiration et reprise après renouvellement ; pause sur masquage, absence de reprise tant que l'annonce reste masquée, puis reprise automatique après rétablissement avec prolongation du temps payé. Le parcours manuel protégé reste distinct.
- Journalisation serveur des nombres de campagnes suspendues et reprises.

## Fichiers concernés

- `migrations/116_sponsored_listing_auto_pause.sql`
- `migrations/137_sponsored_listing_moderation_resume.sql`
- `scripts/rollback/137_sponsored_listing_moderation_resume_down.sql`
- `scripts/rollback/116_sponsored_listing_auto_pause_down.sql`
- `server/services/listing-expiry.js`
- `server/services/stats.js`
- `server/index.js`
- `test/agency-subscriptions-service-pg.test.js`

## Vérifications et limites

- Branche historique de la première implémentation : `fix/task-016-pause-campaign-on-listing-expiry-v2` ; correction actuelle : `fix/task-016-auto-resume-moderation-2026-12-20`.
- La correction actuelle est développée depuis `Nouvelle/Conception_de_sponsoring` ; aucune modification ni fusion vers `main`.
- Tests non déclarés réussis tant que la CI de cette branche n'a pas terminé.
- Migration 116 non exécutée sur la base de production.
- Aucun réglage commercial, compte Neon, Render, déploiement ou donnée réelle modifié.
- Aucune fusion effectuée.


## Décision complémentaire du propriétaire — 20 décembre 2026

Cette décision remplace uniquement l'exception de validation Superadmin du 2 décembre 2026 :
- Après une suspension liée à la modération, la reprise est désormais automatique dès que l'annonce est rétablie et effectivement publiable : statut `PUBLISHED`, visibilité différente de `HIDDEN`, échéance absente ou future.
- Aucune reprise n'est possible tant que l'annonce reste masquée, non publiée ou expirée.
- La durée payée reste gelée pendant toute la suspension et la durée exacte est ajoutée à `ends_at` lors de la reprise.
- La reprise automatique ne requiert aucune intervention supplémentaire du Superadmin.
- Les pauses manuelles restent indépendantes ; la règle ne contourne ni la décision de modération ni les contrôles de publication.
- Aucun remboursement ou remplacement automatique.

## Correction en cours — branche dédiée vers l'intégration

- Le cycle `listingExpiry.runDue()` reprend maintenant les campagnes payées suspendues pour `LISTING_EXPIRED` ou `LISTING_REVIEW`, uniquement lorsque l'annonce est publiée, visible et non expirée.
- Un événement d'audit distinct `RESUMED_LISTING_RESTORED` identifie la reprise après renouvellement ou validation de modération.
- Migration additive 137 et rollback conservateur préparés ; migration non exécutée sur une base réelle.
- Test PostgreSQL étendu pour vérifier l'absence de reprise pendant le masquage, la reprise sans action Superadmin après rétablissement, et le gel du temps payé.
- Aucun déploiement, aucune opération Neon/Render/production.
