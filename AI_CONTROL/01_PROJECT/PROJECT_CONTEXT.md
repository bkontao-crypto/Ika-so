# Contexte du projet

Projet : Ika Sô, application web immobilière.

Dépôt de référence : https://github.com/bkontao-crypto/Ika-so

Stack connue à confirmer dans le dépôt au début de chaque tâche : Node.js (version minimale déclarée >=22), Express 5, PostgreSQL via `pg`. Démarrage connu : `node server/index.js`. Tests : `npm test`.

Le dépôt réel prévaut sur toute information historique de ce document. Vérifier `package.json`, la documentation, les migrations et les workflows avant toute décision technique.

## Principes de conservation
- Ne jamais réinitialiser, vider ou recréer une base de données existante.
- Ne jamais supprimer une migration déjà appliquée.
- Privilégier les migrations additives et réversibles.
- Faire un audit avant toute modification structurelle.
- Ne jamais utiliser la base de production dans la CI.
