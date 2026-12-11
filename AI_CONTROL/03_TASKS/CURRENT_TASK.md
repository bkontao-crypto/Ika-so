# Tâche courante — TASK-025, lot 3 : contrôles HTTP des sauvegardes

- Date : 11/12/2026.
- Base : `main` au commit `f3245cf3195aa865a0fba2ead3496882ca28bca7` (PR #245 fusionnée).
- Autorisation : EXEC-001 ACTIVE ; corrections réversibles, tests et documentation sur branche dédiée. Aucun merge, déploiement, accès Render/Neon/production, secret, paiement réel ni restauration de production.
- Branche : `audit/task-025-batch-3-2026-12-11`. PR #246 brouillon.
- Test ajouté : `test/owner-backups-access-http.test.js`, vrai routeur/service/règles de permission ; DB et exécuteur de sauvegarde simulés.
- Cas ADMIN : refus des quatre routes sans SQL, opération de fichier ni audit de réussite.
- Cas SUPERADMIN : quatre parcours acceptés ; CI #5032 a révélé que les parcours produisent 5 requêtes SQL, et non 4. Il s'agit du compteur du test (la liste exécute deux requêtes), pas d'un défaut applicatif identifié.
- Correctif courant : assertion portée à 5 avec explication ; commit `cfe1322daedaf87722d131acf59e0ea1a698b879`.
- Résultats CI précédents : `npm ci` et `stamp-sw:check` réussis ; `npm test` échoue uniquement sur cette assertion du nouveau test (1129/1130). Construction Docker ignorée car les tests échouent.
- Prochaine étape : contrôler la nouvelle CI sur le HEAD `cfe1322`. Ne pas déclarer validé avant succès complet tests + Docker.
- Limites : aucun test local ; DB et exécuteur backup simulés ; aucune restauration PostgreSQL réelle. Aucun accès Render/Neon/production, migration ou donnée réelle.
- Aucun merge automatique.
