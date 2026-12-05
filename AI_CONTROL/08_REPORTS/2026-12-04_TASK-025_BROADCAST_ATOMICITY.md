# IKA SÔ — Rapport de correction : notifications collectives atomiques

Date : 2026-12-04  
Tâche : sécurité et fiabilité des notifications collectives  
PR : https://github.com/bkontao-crypto/Ika-so/pull/159  
Branche : `fix/task-025-broadcast-atomicity-2026-12-04`

## Constat

Le service `broadcastNotification` vérifiait déjà la permission `owner.stats` et limitait les cibles à une liste blanche (`ALL`, `STAFF`, `AGENCIES`). En revanche, la sélection des destinataires, les insertions dans `ika_notifications` et l'audit étaient exécutés par des requêtes séparées, hors transaction commune. Une erreur au milieu de la boucle pouvait donc laisser une diffusion partielle sans journal d'audit cohérent.

## Correction proposée

- Vérification de permission conservée avant toute requête métier.
- Validation stricte de la cible conservée avant toute transaction.
- Sélection des destinataires, insertions des notifications et audit `BROADCAST` regroupés dans une transaction PostgreSQL unique.
- L'audit utilise le même client transactionnel.
- Toute erreur provoque le rollback de l'ensemble ; aucun audit de succès n'est écrit séparément.

## Tests ajoutés

- Vérifie que la sélection et les insertions utilisent le client transactionnel.
- Vérifie que l'audit est appelé avec ce même client.
- Simule une panne à la deuxième insertion et vérifie que l'opération échoue, que la transaction est annulée et que l'audit de succès n'est pas appelé.
- Les tests existants couvrent les cibles inconnues et le refus d'accès sans permission `owner.stats`.

## Vérifications et limites

- CI : en cours au moment de la rédaction ; ne pas considérer la PR validée avant la conclusion GitHub.
- Les tests de régression utilisent un client PostgreSQL simulé ; le rollback réel sur PostgreSQL de test reste à exécuter.
- Aucun envoi externe, aucune donnée réelle, aucune migration et aucun changement Render/Neon/production.
- PR en brouillon, non fusionnée. La fusion et le déploiement restent sous le contrôle du propriétaire.
