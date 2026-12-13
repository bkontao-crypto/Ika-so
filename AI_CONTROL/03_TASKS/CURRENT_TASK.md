# Tâche courante — TASK-050 : publicité V1, soumission et modération

- Date : 13/12/2026.
- Base : `Nouvelle/Conception_de_sponsoring` ; dernière migration vérifiée : 134.
- Autorisation : niveau C accordé explicitement le 13/12/2026 pour créer la migration additive 135 et effectuer les tests PostgreSQL isolés.
- Branche : `task/task-050-publicite-soumission-moderation-2026-12-13`.
- PR cible : `Nouvelle/Conception_de_sponsoring` exclusivement.
- Statut : EN COURS — premier CI a exécuté 1171 tests (1170 réussis, 1 échec de fixture TASK-050) ; fixture corrigée, nouveau CI à vérifier.
- Autorisation consignée : `AI_CONTROL/09_DECISIONS/APPROVALS.md`.

## Livraison technique de ce sous-lot

- `migrations/135_campaign_moderation_workflow.sql` : dossiers versionnés par campagne SPONSORED, états de soumission/revue/décision/recours, échéance du recours calculée côté base à 48 heures, séparation des modérateurs, un seul dossier actif par campagne.
- `ika_campaign_moderation_events` : journal append-only (UPDATE/DELETE/TRUNCATE refusés).
- `scripts/rollback/135_campaign_moderation_workflow_down.sql` : rollback transactionnel qui refuse si des dossiers ou événements existent.
- `test/campaign-moderation-pg.test.js` : base jetable dérivée de `DATABASE_URL_TEST`, migration, idempotence, rollback vide, contraintes et protection de l'historique.
- `scripts/rollback/LISEZ-MOI.md` : règle de refus du rollback 135 documentée.

## Limites et garde-fous

Aucune migration exécutée sur Neon ou en production ; aucune donnée existante modifiée ; aucun produit activé ; aucune commande ni paiement modifié. Aucun code applicatif de soumission/modération n'est inclus dans ce sous-lot. Aucun test n'est déclaré réussi avant lecture des contrôles CI.

## Prochaine action

Ouvrir une PR brouillon vers `Nouvelle/Conception_de_sponsoring`, attendre les contrôles CI PostgreSQL sur le SHA exact, corriger les échecs, puis reprendre l'intégration service/API.
