# Relais IKA SÔ — 13/12/2026 — TASK-050

- Dépôt : bkontao-crypto/Ika-so.
- Branche de référence : `Nouvelle/Conception_de_sponsoring`.
- Branche de travail : `task/task-050-publicite-soumission-moderation-2026-12-13`.
- PR #265 : brouillon, ouverte vers `Nouvelle/Conception_de_sponsoring` exclusivement.
- PR #264 : fusionnée dans la branche de test, documentation de tâche uniquement.
- PR #263 : fermée sans fusion car elle ciblait `main`. Aucune intégration TASK-050 vers `main`.
- TASK-025 : arrêtée par instruction explicite du propriétaire ; ne pas reprendre.
- Autorisation C TASK-050 : accord explicite reçu le 13/12/2026 pour migration additive et tests PostgreSQL isolés sur la branche de test seulement.

## Socle SQL 135 — terminé et validé par CI

Fichiers :
- `migrations/135_campaign_moderation_workflow.sql`
- `scripts/rollback/135_campaign_moderation_workflow_down.sql`
- `test/campaign-moderation-pg.test.js`
- `scripts/rollback/LISEZ-MOI.md` (refus du rollback 135 documenté)
- `AI_CONTROL/09_DECISIONS/APPROVALS.md` (autorisation C consignée)

Fonctions du schéma :
- Dossiers versionnés de modération pour campagnes SPONSORED.
- États de soumission, revue, décision, correction et recours.
- Échéance de recours calculée à 48 heures par trigger SQL.
- Modérateur de recours distinct du premier modérateur.
- Un seul dossier actif par campagne.
- Historique append-only, protégé contre UPDATE/DELETE/TRUNCATE.
- Rollback transactionnel refusé si un dossier ou événement existe.

## Preuve CI

- Workflow GitHub Actions #5249.
- Commit de code testé : `40c911b6de234b83d201c664ecd25d52e2585703`.
- `npm test` : **1171/1171 réussis, 0 échec, 0 ignoré**.
- Test TASK-050 : réussi (n°115).
- Jobs `service-worker`, `test` PostgreSQL et `docker` : réussis.
- Les commits suivants de la tête PR sont uniquement documentaires (`CURRENT_TASK.md`, `LIVE.md`).

Le premier run #5247 avait révélé un défaut de fixture de test (champ `submitted_by` absent dans deux insertions négatives). Correctif au commit `40c911b6`, validé par le run #5249. Aucun échec résiduel.

## Limites

Aucune migration exécutée sur Neon/production ; aucun changement de données/configuration de production ; aucun produit activé ; aucune commande ni paiement modifié. Aucune fusion, aucun déploiement. Le parcours applicatif complet n'est pas encore livré.

## Prochaine action

Intégrer le cycle de revue au service de campagne et aux routes : soumission explicite, consultation des dossiers/historiques, actions de modération protégées par permissions, refus motivés, correction/nouvelle soumission, recours avec modérateur différent et journalisation. Le paiement et la programmation ne pourront intervenir qu'après approbation et confirmation serveur.
