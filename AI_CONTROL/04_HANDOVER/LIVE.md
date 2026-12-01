# Carte de relais

- Statut : TASK-016 prioritaire et en cours sur feature/task-016-abonnements-sponsoring.
- TASK-015 : recette visuelle mise en pause à la demande du propriétaire ; code fusionné et CI historique réussie, validation navigateur encore à faire.
- Autorisation TASK-016 : développement demandé le 2026-12-01 ; niveau A pour travaux sans migration, niveau C obligatoire pour migration/production/fusion.
- Périmètre et décisions : AI_CONTROL/03_TASKS/TASK-016_ABONNEMENTS_SPONSORING.md.
- État de départ : aucune PR ouverte ni branche TASK-016 détectée ; branche dédiée créée depuis main. Réutiliser commandes/paiements, activateurs, Premium historique, BOOST, campagnes et page #/formules.
- Fait : vérification du backlog, règles AI_CONTROL, garde-fous données et mécanismes existants ; branche dédiée ; règles pures et tests de contrat ajoutés pour statuts d'abonnement, période de grâce, prix/durées, progression des avantages et rotation sponsoring.
- Fichiers code : server/lib/agency-subscriptions.js ; test/agency-subscriptions.test.js. Le comparateur de rotation départage de façon stable les campagnes à impressions égales.
- Vérification locale : non exécutée dans cette session ; CI GitHub à déclencher/contrôler via PR. Les tests ne sont pas déclarés réussis.
- Aucune migration, modification de base, activation, fusion, déploiement ou changement Render/Neon.
- Prochaine action : poursuivre l'audit des schémas/campagnes/permissions/notifications puis préparer l'intégration métier ; demander un accord niveau C avant toute migration.
