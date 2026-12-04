## Mise à jour — 04/12/2026 — TASK-025 / E09 append-only
- Branche : `fix/task-025-e09-append-only-2026-12-04` (base `main`).
- Correctif préparé : migration additive `migrations/121_moderation_audit_append_only.sql` ; UPDATE/DELETE/TRUNCATE refusés sur `ika_moderation_audit`, INSERT autorisé.
- Test PostgreSQL ajouté : `test/moderation-audit-append-only-pg.test.js` ; contrôle des triggers réels et de la fonction sur table temporaire, avec garde `DATABASE_URL_TEST` (nom de base contenant « test »).
- CI du HEAD initial `f5a4284e2d397a1e161b05e6009ef79e8f5456c5` : échec de `npm test` sur deux garde-fous du dépôt, car le fichier portait à tort le numéro 061 déjà utilisé et ne disposait pas de rollback. Correction : migration renumérotée 121 et rollback `scripts/rollback/121_moderation_audit_append_only_down.sql` ajouté ; attendre la CI du nouveau HEAD.
- Aucune fusion, aucun déploiement, aucune migration Render/Neon/production.
- Rapport : `AI_CONTROL/08_REPORTS/2026-12-04_TASK-025_E09_APPEND_ONLY.md`.
- Suite prévue : atomicité des opérations Trust et modération, sur une branche dédiée.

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
