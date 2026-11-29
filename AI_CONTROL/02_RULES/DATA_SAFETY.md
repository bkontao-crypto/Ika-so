# Protection des données et migrations

- Interdiction de réinitialiser, vider, supprimer ou remplacer une base existante.
- Interdiction de supprimer des tables, colonnes, données, migrations ou historiques sans accord explicite et analyse d'impact.
- Préférer les migrations additives : nouvelles colonnes/tables/index, compatibilité ascendante et plan de retour.
- Avant migration : identifier l'environnement, sauvegarde disponible, dépendances, volume/risque, script de vérification et rollback.
- Ne jamais prétendre qu'une sauvegarde existe sans preuve.
- Les tests d'intégration utilisent une base dédiée non-production.
- Si l'environnement ou la cible de base est incertain, arrêter et demander clarification.
- Aucune modification de production, de Neon ou de Render sans autorisation explicite et distincte.

## Numéros de migration
Deux agents ont déjà pris le même numéro (conflit des migrations 104, 29/11/2026). Pour l'éviter :
1. Lire `migrations/` sur la branche principale **et** les branches et PR ouvertes avant de nommer une migration.
2. Le prochain numéro libre est indiqué dans `ETAT_REPRISE_AGENT.md` ; le revérifier avant usage, il peut être périmé.
3. Une seule tâche à la fois peut créer une migration. La signaler dans `CURRENT_TASK.md`.
4. `test/depot-integrite.test.js` refuse les numéros en double : en cas d'échec, renuméroter la migration la plus récente.

## Retour arrière
Chaque migration a son script de retour arrière dans `scripts/rollback/` (convention décrite dans la fiche de reprise). Les retours arrière s'appliquent du plus récent au plus ancien. Ne jamais appliquer un retour arrière sur une base de production sans autorisation explicite.
