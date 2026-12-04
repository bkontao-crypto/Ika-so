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
