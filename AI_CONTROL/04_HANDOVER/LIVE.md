# Relais — mise à jour du 04/12/2026 — TASK-025 / audit interne

- Rapport : `AI_CONTROL/08_REPORTS/2026-12-04_AUDIT_BRANCHES_INTERNES_JOURNAUX.md`.
- Branche documentaire : `audit/task-025-internal-audit-logs-2026-12-04`.
- Constats prioritaires : E09 (migration 061) ne protège pas UPDATE/DELETE/TRUNCATE ; routes avalent des erreurs d'audit ; opérations Trust et certaines opérations de modération mutent puis auditent hors transaction ; `dismissReport` ne vérifie pas la ligne modifiée.
- `ika_admin_audit` : schéma protégé en ajout seul par migration 022, mais aucune insertion applicative repérée hors fonction de purge ; `accounts.audit` écrit dans `ika_audit`.
- Aucun code ni migration modifiés ; aucune base réelle consultée, aucun accès Render/Neon, aucun secret, aucune migration ni déploiement.
- PR #151 : CI verte sur le HEAD connu, brouillon/non fusionnée. PR #150 : correction restore avec CI verte, brouillon/non fusionnée.
- Prochaine action : préparer un correctif atomique et testable pour journaux E09/Trust/modération, sur branche distincte.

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
