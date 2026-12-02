# TASK-016 — Pause automatique du sponsoring selon l'état de l'annonce liée

## Décision métier du propriétaire — 2 décembre 2026

Option A confirmée :
- Une annonce liée expirée entraîne la mise en pause automatique de la campagne payée.
- Le temps contractuel est gelé pendant cette pause.
- Après renouvellement, la campagne reprend automatiquement uniquement si l'annonce est de nouveau publiée, visible et non expirée ; la durée exacte de pause est ajoutée à `ends_at`.
- Une annonce masquée ou suspendue par modération entraîne une pause distincte qui ne reprend pas automatiquement. La reprise exige une validation Superadmin, après rétablissement de l'annonce dans un état publiable.
- Aucune compensation ni aucun remboursement automatique n'est créé par cette règle.

## Implémentation préparée

- Migration additive 116 : cause de pause `MANUAL`, `LISTING_EXPIRED` ou `LISTING_REVIEW`, plus journal technique des transitions automatiques.
- Le cycle existant `listingExpiry.runDue()`, exécuté périodiquement, détecte les campagnes payées actives dont l'annonce n'est plus diffusable.
- Les campagnes arrêtées pour expiration reprennent automatiquement après renouvellement de l'annonce.
- Les campagnes arrêtées pour modération restent en pause ; `setCampaignStatus(ACTIVE)` exige le rang SUPERADMIN pour cette cause et vérifie à nouveau la publication, la visibilité et l'échéance de l'annonce.
- Les pauses manuelles restent indépendantes et ne sont pas reprises par le mécanisme automatique.
- Tests PostgreSQL ajoutés : pause sur expiration, reprise après renouvellement avec prolongation du temps payé, pause sur masquage, refus de reprise par un ADMIN et reprise par SUPERADMIN.
- Journalisation serveur des nombres de campagnes suspendues et reprises.

## Fichiers concernés

- `migrations/116_sponsored_listing_auto_pause.sql`
- `scripts/rollback/116_sponsored_listing_auto_pause_down.sql`
- `server/services/listing-expiry.js`
- `server/services/stats.js`
- `server/index.js`
- `test/agency-subscriptions-service-pg.test.js`

## Vérifications et limites

- Branche dédiée : `fix/task-016-pause-campaign-on-listing-expiry`.
- Cette correction est empilée sur la PR 115 (rejet des annonces expirées avant création/commande/paiement) ; la PR 115 doit être intégrée avant cette PR.
- Tests non déclarés réussis tant que la CI de cette branche n'a pas terminé.
- Migration 116 non exécutée sur la base de production.
- Aucun réglage commercial, compte Neon, Render, déploiement ou donnée réelle modifié.
- Aucune fusion effectuée.
