# Tâche courante — TASK-050 : publicité V1, soumission et modération

- Date : 13/12/2026.
- Base : `Nouvelle/Conception_de_sponsoring` ; dernière migration vérifiée avant ce lot : 134.
- Autorisation : niveau C accordé explicitement le 13/12/2026 pour migration additive 135 et tests PostgreSQL isolés.
- Branche : `task/task-050-publicite-soumission-moderation-2026-12-13`.
- PR : [#265](https://github.com/bkontao-crypto/Ika-so/pull/265), brouillon, cible exclusivement `Nouvelle/Conception_de_sponsoring`.
- Statut : EN COURS — socle SQL 135 validé par CI ; intégration service/API à poursuivre.
- Autorisation consignée : `AI_CONTROL/09_DECISIONS/APPROVALS.md`.

## Socle SQL livré et validé

- `migrations/135_campaign_moderation_workflow.sql` : dossiers versionnés par campagne SPONSORED, états de soumission/revue/décision/recours, échéance de recours calculée côté base à 48 heures, séparation des modérateurs, un seul dossier actif par campagne.
- `ika_campaign_moderation_events` : journal append-only (UPDATE/DELETE/TRUNCATE refusés).
- `scripts/rollback/135_campaign_moderation_workflow_down.sql` : rollback transactionnel qui refuse si des dossiers ou événements existent.
- `test/campaign-moderation-pg.test.js` : base jetable issue de `DATABASE_URL_TEST`, migration, idempotence, rollback vide, contraintes, délai de recours, second modérateur, append-only et rollback protégé.
- `scripts/rollback/LISEZ-MOI.md` : règle de refus du rollback 135 documentée.

## Preuve CI

- Workflow GitHub Actions #5249 sur le commit de code testé `40c911b6de234b83d201c664ecd25d52e2585703`.
- `npm test` : **1171 réussis / 0 échec / 0 ignoré**.
- Test TASK-050 : réussi (test n°115).
- Jobs `service-worker`, `test` (PostgreSQL) et `docker` : réussis.
- Les deux commits de suivi postérieurs sur la tête PR ne changent que `CURRENT_TASK.md` et `LIVE.md`, pas le code SQL/test.

## Garde-fous

Aucune migration exécutée sur Neon ou en production ; aucune donnée existante modifiée ; aucun produit activé ; aucune commande ni paiement modifié. Aucune fusion, aucun déploiement, aucun paiement réel, aucune activation commerciale. Aucun travail sur `main`.

## Prochaine action exacte

Brancher le nouveau cycle dans le service de campagne : soumission explicite, lecture du dossier courant et de l'historique, actions de modération avec permissions, décisions motivées, recours avec séparation du modérateur, événements historisés. Le paiement ne devra être accessible qu'après approbation.
