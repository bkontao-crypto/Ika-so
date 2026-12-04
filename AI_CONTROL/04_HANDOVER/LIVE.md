# Carte de relais — IKA SÔ

## Mission active — TASK-025 / sauvegardes et restauration PostgreSQL (03/12/2026)
- PR #145 fusionnée : URL PostgreSQL retirées des arguments des outils.
- PR #146 fusionnée : variables PG* retirées des utilitaires non connectés à PostgreSQL.
- PR #147 en brouillon sur la branche `audit/task-025-restore-endpoint-guard-2026-12-03` : renforcement anti-production et isolation des identifiants.
- Corrections : comparaison DNS/IP/port pour bloquer les alias vers le serveur de production ; arrêt sûr si DNS échoue ; URL PostgreSQL gardées hors de l'environnement des processus Python ; variables PG* retirées des inspections et utilitaires ; `DATABASE_URL` retirée dès le début du script de sauvegarde.
- Fichiers : `scripts/backup.sh`, `scripts/restore-check.sh`, tests dédiés, `README.md`, `Important/README.md`.
- Tests : nouveaux cas ajoutés ; CI du HEAD en cours au dernier contrôle. Les exécutions précédentes ont révélé des défauts de quoting et de fixture Python, corrigés dans les commits suivants ; seul le résultat du HEAD final comptera.
- Aucun accès Render/Neon/production, aucun secret réel, aucune sauvegarde/restauration réelle, aucune migration, aucun déploiement. Le propriétaire garde la fusion.
- Prochaine action : contrôler CI du HEAD final, corriger tout échec, puis reprendre l'audit des contrôles de restauration et des flux notifications/newsletters.


## Mission active — TASK-025 / append-only du journal E09 (04/12/2026)
- PR #153 en brouillon : https://github.com/bkontao-crypto/Ika-so/pull/153 ; branche `fix/task-025-moderation-audit-append-only-2026-12-04`.
- Migration 132 protège `ika_moderation_audit` au niveau PostgreSQL : INSERT autorisé ; UPDATE/DELETE et TRUNCATE refusés.
- Test PostgreSQL dédié avec DATABASE_URL_TEST et rollback SQL non destructif ajoutés.
- Workflow PR #3338 / run 47354050154 en cours sur le premier HEAD ; recontrôler le workflow du HEAD après les commits de documentation.
- Aucun accès production/Render/Neon, aucune migration réelle, aucun merge ni déploiement. Propriétaire conserve la fusion.
- Suite : rendre atomiques les opérations Trust et modération avec leurs journaux d'audit.
