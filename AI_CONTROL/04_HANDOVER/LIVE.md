# Carte de relais — IKA SÔ

## Mission active — TASK-025 / protection des sauvegardes et restauration (03/12/2026)
- PR #145 fusionnée : les URL PostgreSQL ne sont plus transmises en arguments aux outils.
- PR #146 fusionnée : les variables PG* sont retirées de l'environnement de `age`, `sha256sum` et `pg_restore --list`, et conservées uniquement pour les connexions PostgreSQL nécessaires.
- Revue suivante : garde anti-production de `scripts/restore-check.sh`. Le contrôle initial comparait les noms d'hôtes, mais deux alias DNS pouvaient désigner le même serveur.
- Correction et tests ajoutés sur la branche `audit/task-025-restore-endpoint-guard-2026-12-03` : comparaison des couples IP/port résolus, refus si les points de terminaison se recoupent, refus si DNS ne peut pas être vérifié.
- Fichiers modifiés : `scripts/restore-check.sh`, `test/restore-check-script.test.js`.
- Statut : code poussé sur branche dédiée ; CI à exécuter via PR brouillon. Pas de fusion, déploiement, migration réelle, accès Render/Neon/production ou secret.
- Prochaine action : ouvrir/contrôler la PR, corriger tout échec CI, puis reprendre l'audit des scripts de sauvegarde et des contrôles de restauration simulés.
