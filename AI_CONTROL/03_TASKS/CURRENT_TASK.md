# Tâche courante — TASK-050 : publicité V1, soumission et modération

- Date : 13/12/2026.
- Branche de référence : `Nouvelle/Conception_de_sponsoring`.
- Branche de travail : `task/task-050-publicite-soumission-moderation-2026-12-13`.
- PR : [#265](https://github.com/bkontao-crypto/Ika-so/pull/265), brouillon, cible exclusivement `Nouvelle/Conception_de_sponsoring`.
- Statut : SOUS-LOT SQL TERMINÉ ET VALIDÉ ; intégration service/API en attente de décision du propriétaire.
- Autorisation C : accord explicite reçu le 13/12/2026 pour migration additive 135 et tests PostgreSQL isolés ; consigné dans `AI_CONTROL/09_DECISIONS/APPROVALS.md`.

## Sous-lot SQL livré

- `migrations/135_campaign_moderation_workflow.sql` : dossiers versionnés pour campagnes SPONSORED, états de revue/décision/recours, délai de recours calculé à 48 heures, séparation du modérateur initial et du modérateur de recours, un seul dossier actif par campagne.
- `ika_campaign_moderation_events` : journal append-only (UPDATE/DELETE/TRUNCATE refusés).
- `scripts/rollback/135_campaign_moderation_workflow_down.sql` : rollback transactionnel qui refuse si un dossier ou événement existe.
- `test/campaign-moderation-pg.test.js` : base jetable issue de `DATABASE_URL_TEST`, migration, idempotence, rollback vide, contraintes, recours, append-only et rollback protégé.
- `scripts/rollback/LISEZ-MOI.md` : règle de refus du rollback 135 documentée.

## Validation

- Workflow GitHub Actions #5249.
- Commit de code testé : `40c911b6de234b83d201c664ecd25d52e2585703`.
- `npm test` : **1171 réussis / 0 échec / 0 ignoré**.
- Test TASK-050 : réussi (test n°115).
- Jobs `service-worker`, `test` PostgreSQL et `docker` : réussis.
- Les commits suivants sur la tête PR ne changent que les documents de suivi.

## Limites

Aucune migration exécutée sur Neon ou en production ; aucune donnée existante modifiée ; aucun produit activé ; aucune commande ni paiement modifié. Aucun service, route ou écran n'a été modifié dans ce sous-lot. Aucune fusion, aucun déploiement, aucun paiement réel, aucune activation commerciale. Aucun travail sur `main`.

## Prochaine étape proposée — hors du sous-lot autorisé

Intégrer le cycle de revue dans les services et routes : soumission explicite, consultation du dossier et de l'historique, actions de modération protégées par permissions, décisions motivées, correction/nouvelle soumission, recours confié à un autre modérateur et journalisation. Le paiement devra rester inaccessible avant approbation.

État : en attente d'une instruction du propriétaire pour ouvrir ce sous-lot applicatif.
