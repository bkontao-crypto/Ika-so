# Carte de relais

- Statut : TASK-015 en cours sur `feature/task-015-transactions`.
- Étape 1 réalisée dans le dépôt : règles métier pures des dossiers location/vente, validation par justificatifs et transitions de statuts ; verrou commission explicite (payeur agence/propriétaire, bénéficiaire IKA SÔ, taux/montant nuls, aucune exigibilité).
- Fichiers : `server/lib/transaction-rules.js`, `test/transaction-rules.test.js`, `AI_CONTROL/03_TASKS/TASK-015_TRANSACTIONS.md`.
- Tests : fichier de tests ajouté ; non exécuté localement dans cette session. CI à contrôler après ouverture de la PR.
- Garde-fou juridique : aucune commission calculée, exigible, inscrite au journal ou payable avant avis juridique professionnel préalable au Mali et validation du barème.
- Étapes restantes : persistance, service/routes, permissions, justificatifs privés, interfaces, tests d'intégration et recette.
- Migration : aucun SQL ajouté ni exécuté. Prérequis de sauvegarde/restauration non démontrés ; toute migration reste bloquée jusqu'à preuve de ces prérequis.
- Retraits toujours désactivés ; aucun paiement, déploiement, Neon ou Render.
- Fusion réservée au propriétaire (niveau C dès qu'une migration est incluse).
