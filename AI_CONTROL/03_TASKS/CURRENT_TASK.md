# Tâche en cours

- Statut : TASK-015 EN COURS — phase 2, persistance et API des dossiers de transactions immobilières.
- Étape 1 : PR n°95 fusionnée par le propriétaire ; règles métier pures présentes ; CI après fusion vérifiée (workflow GitHub Actions 46665181360).
- Branche active : `feature/task-015-persistence-api`.
- Phase 2 préparée : migration additive 112, tables transactions/historique/justificatifs, service, routes participants/personnel et test PostgreSQL `test/transactions-pg.test.js`.
- Vérifications à venir : CI de la PR, tests PostgreSQL, permissions, transitions, téléchargement privé et absence d'écriture financière. Aucun test local exécuté par cet agent.
- Sauvegarde/restauration : confirmation déclarative de l'utilisateur ; preuves et journaux non relus indépendamment. Aucune migration exécutée sur une base réelle ou de production.
- Décisions : payeur prévu = agence ou propriétaire (modèle A) ; bénéficiaire = IKA SÔ ; barème PENDING, taux et montant NULL.
- Garde-fou juridique : aucune commission calculée, exigible, inscrite au journal ou payable avant avis juridique professionnel préalable au Mali et validation du barème.
- Retraits : rester désactivés ; aucun changement aux réglages TASK-014.
- Exclusions : aucune fusion, aucun déploiement, aucun appel de paiement réel, aucune écriture financière, aucune opération Neon/Render/production.
- Prochaine action : vérifier le code et ouvrir une PR de phase 2 pour revue et CI ; fusion réservée au propriétaire.
