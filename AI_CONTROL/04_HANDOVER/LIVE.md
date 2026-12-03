# Carte de relais — IKA SÔ

## Mission active — TASK-025 / audit des services et délégations staff (03/12/2026)
- Branche active : `audit/task-025-staff-service-coverage-2026-12-03`, créée depuis main au commit `041db6d98b993d1c7e8d3d05d3beb9397db7e2cc`.
- Autorisation : EXEC-001 active ; corrections réversibles, tests et documentation sur branche dédiée. Aucune fusion, aucun déploiement, aucune migration réelle, aucun accès/changement Render/Neon/production, aucun secret.
- PR #140 / TASK-024 fusionnée dans main ; commit `041db6d98b993d1c7e8d3d05d3beb9397db7e2cc` ; CI post-fusion run #3117 réussie.
- Inventaire de départ : 216 endpoints runtime, 215 déclarations statiques. Après les six gardes partenaires ajoutées : 119 déclarations à garde explicite + 96 déclarations à garde service = 215.
- Correction 1 : `places.createZones` valide et insère les quartiers sur une seule transaction PostgreSQL ; une erreur SQL au milieu annule tout le lot. Test de rollback ajouté.
- Correction 2 : les six routes `/staff/partners*` exigent la délégation Owner `partners` ET conservent la permission métier `contenu.gerer`. Tests HTTP couvrant USER, MODERATOR, ADMIN sans délégation, ADMIN avec permission seule, ADMIN avec module mais sans permission, ADMIN correctement délégué et SUPERADMIN.
- CI code final : run #3128, HEAD `780668bfb8b39a548e1423e2bfbcb00abf9d64e7` : **913 tests réussis, 0 échec, 0 ignoré** ; `npm ci` et `stamp-sw:check` réussis.
- Les runs #3121/#3122 ont échoué pendant l'ajustement des tests : fixture de service partenaire manquante et compteurs statiques non mis à jour. Ces deux causes ont été corrigées avant le run #3128.
- Revue ciblée : places, partners, owner-delegations, rule-exceptions, activations, monetization, agency-subscriptions, orders, referral, referral-journal et owner-center. La revue exhaustive des 96 appels de service et les tests positifs/négatifs des 216 endpoints restent à compléter.
- PR #141 ouverte en brouillon : https://github.com/bkontao-crypto/Ika-so/pull/141. Le propriétaire garde la fusion et le déploiement.
- Suite : terminer l'audit des 96 contrôles de service et compléter la couverture HTTP des 216 endpoints.
