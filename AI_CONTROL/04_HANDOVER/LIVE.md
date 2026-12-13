# Relais IKA SÔ — 13/12/2026 — TASK-050

- Dépôt : bkontao-crypto/Ika-so.
- Branche de référence : `Nouvelle/Conception_de_sponsoring`.
- Branche de travail : `task/task-050-publicite-soumission-moderation-2026-12-13`.
- PR #265 : brouillon, ouverte vers `Nouvelle/Conception_de_sponsoring` exclusivement ; aucune fusion.
- PR #264 : fusionnée dans la branche de test, documentation de tâche uniquement.
- PR #263 : fermée sans fusion car elle ciblait `main`.
- TASK-025 : arrêtée par instruction explicite du propriétaire ; ne pas reprendre.
- Autorisation C TASK-050 : migration additive 135 et tests PostgreSQL isolés exclusivement sur la branche de test.

## Sous-lot SQL terminé

- Migration : `migrations/135_campaign_moderation_workflow.sql`.
- Rollback protégé : `scripts/rollback/135_campaign_moderation_workflow_down.sql`.
- Test : `test/campaign-moderation-pg.test.js`.
- Documentation rollback : `scripts/rollback/LISEZ-MOI.md`.
- Autorisation : `AI_CONTROL/09_DECISIONS/APPROVALS.md`.

Le schéma ajoute les dossiers versionnés de modération des campagnes SPONSORED, les états de revue/décision/recours, l'échéance de recours à 48 heures, le contrôle d'un second modérateur, un index d'unicité des dossiers actifs et un journal append-only. Le rollback refuse toute suppression si l'historique existe.

## Preuve de tests

- GitHub Actions #5249.
- SHA de code testé : `40c911b6de234b83d201c664ecd25d52e2585703`.
- `npm test` : **1171/1171 réussis, 0 échec, 0 ignoré**.
- Test TASK-050 : réussi (n°115).
- Jobs `service-worker`, `test` PostgreSQL et `docker` : réussis.
- Les commits postérieurs sur la tête PR sont documentaires uniquement.

## Exclusions respectées

Aucune migration exécutée sur Neon/production ; aucune donnée existante modifiée ; aucun produit activé ; aucune commande/paiement modifié ; aucun déploiement ; aucune fusion. Aucune modification sur `main`.

## État actuel et suite

Le sous-lot SQL et ses tests sont terminés. Aucun service, route ou écran n'a été modifié dans cette étape.

La prochaine étape proposée est l'intégration service/API de la soumission et de la modération, puis l'interface annonceur et la file Super Admin. Cette étape applicative reste en attente d'une instruction explicite du propriétaire.
