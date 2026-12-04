# Relais IKA SÔ — mise à jour du 04/12/2026

- PR #150 : correction DNS rebinding/TOCTOU sur `scripts/restore-check.sh`, commit `a9fca086b9337ebe884632965f3b312a893562ac`. CI #3310 (push) et #3311 (pull_request) réussies : 926 tests, 0 échec, 0 ignoré ; `stamp-sw:check` et `npm ci` réussis. PR brouillon, non fusionnée.
- PR #151 : documentation de la revue de gardes de services TASK-025, lot 5 ; brouillon, non fusionnée. Revue initiale de 8 services consignée dans la matrice. CI de la branche documentaire à vérifier avant validation.
- Poursuite : vérifier les contrôles des services restants, puis construire les tests HTTP par rôle pour les 216 endpoints runtime.
- Aucun accès Render/Neon/production, aucun secret, aucune sauvegarde/restauration réelle, aucune migration ni aucun déploiement.

---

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
