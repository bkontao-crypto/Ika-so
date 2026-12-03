# Carte de relais — IKA SÔ

## Mission active — TASK-025 / audit des services et délégations staff (03/12/2026)
- Branche active : `audit/task-025-batch-2-2026-12-03`, créée depuis `main` au commit `91179fbe5aa92f435deef46b8eb39b253f3585be`.
- Autorisation EXEC-001 active : corrections réversibles, tests et documentation sur branche dédiée ; aucune fusion, aucun déploiement, aucune migration réelle, aucun accès/changement Render/Neon/production, aucun secret.
- PR #140 / TASK-024 et PR #141 / TASK-025 lot 1 sont fusionnées par le propriétaire. PR #141 merge commit : `91179fbe5aa92f435deef46b8eb39b253f3585be`.
- Inventaire : 216 endpoints runtime, 215 déclarations statiques ; 119 gardes explicites et 96 déclarations contrôlées au niveau service.
- Lot 1 fusionné : quartiers en transaction atomique ; six routes partenaires protégées par le module Owner `partners` et la permission métier `contenu.gerer`.
- Lot 2 sur la branche active : `reviews.hide` et `reviews.dismissReports` sont transactionnels ; avis inexistant refusé en 404 ; audit écrit dans la même transaction.
- Tests lot 2 : run #3152 sur HEAD `26d58d12108d3db9b2be648c5ce81762975e5425` — 919 réussis, 0 échec, 0 ignoré ; `npm ci` et `stamp-sw:check` réussis.
- Services revus dans ce lot : geo, advertiser-center, reviews, alerts, site-header, home-forms, homepage-settings, owner-delegations, permission-grants, rule-exceptions.
- Suite : audit des routes restantes, matrice HTTP par rôle et mise à jour du rapport Phase 0 ; ouvrir une PR brouillon après CI documentaire. Le propriétaire garde fusion et déploiement.
