# Protection des données et migrations

- Interdiction de réinitialiser, vider, supprimer ou remplacer une base existante.
- Interdiction de supprimer des tables, colonnes, données, migrations ou historiques sans accord explicite et analyse d'impact.
- Préférer les migrations additives : nouvelles colonnes/tables/index, compatibilité ascendante et plan de retour.
- Avant migration : identifier l'environnement, sauvegarde disponible, dépendances, volume/risque, script de vérification et rollback.
- Ne jamais prétendre qu'une sauvegarde existe sans preuve.
- Les tests d'intégration utilisent une base dédiée non-production.
- Si l'environnement ou la cible de base est incertain, arrêter et demander clarification.
