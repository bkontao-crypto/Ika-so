# Carte de relais — IKA SÔ

## Mission active — TASK-025 / audit des services et délégations staff (03/12/2026)
- Branche active : `audit/task-025-staff-service-coverage-2026-12-03`, créée depuis main au commit `041db6d98b993d1c7e8d3d05d3beb9397db7e2cc`.
- Autorisation : EXEC-001 active ; corrections réversibles, tests et documentation sur branche dédiée. Aucune fusion, aucun déploiement, aucune migration réelle, aucun accès/changement Render/Neon/production, aucun secret.
- PR #140 / TASK-024 fusionnée dans main ; commit de fusion/head main `041db6d98b993d1c7e8d3d05d3beb9397db7e2cc` ; CI post-fusion run #3117 réussie.
- Inventaire staff : 216 endpoints runtime, 215 déclarations statiques ; 113 gardes explicites et 102 contrôles au niveau service. La couverture HTTP positive/négative exhaustive reste ouverte.
- Correction 1 : `places.createZones` utilise désormais `db.transaction` pour valider et insérer tout le lot sur une connexion ; une erreur SQL annule le lot. Test de rollback ajouté. Run #3120, HEAD `47c024d0ea440642a7d659b413ef7176fc5232db` : SUCCESS.
- Correction 2 : les six routes `/staff/partners*` exigent la délégation Owner `partners` ET conservent la permission `contenu.gerer`. Tests HTTP ajoutés pour USER, MODERATOR, ADMIN sans module, ADMIN avec permission seule, ADMIN avec module mais sans permission, ADMIN correctement délégué et SUPERADMIN.
- Validation correction 2 : runs #3121 (HEAD `815ae37ec7382d4d36ed1e9795f0512829552c18`) et #3122 (HEAD `b72c7e94926f5ee12bf09b37695ac0354d33acd7`) en cours au dernier contrôle.
- Revue ciblée effectuée : places, partners, owner-delegations, rule-exceptions, activations, monetization, agency-subscriptions, orders, referral, referral-journal et owner-center. Revue exhaustive des 102 appels de service non terminée.
- Suite : vérifier CI finale, compléter la matrice service → garde → permission → module → tests HTTP ; corriger chaque écart réversible trouvé ; mettre à jour le rapport Phase 0.
