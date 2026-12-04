# RECTIFICATION DE RELAIS — 04/12/2026

Cette note remplace les statuts obsolètes indiquant encore PR #147 « en brouillon » ou sa CI « en cours ».

- PR #147 est **fusionnée** dans `main` le 04/12/2026 à 00:07 UTC ; merge commit `68724d0acf7404f71627188a90457c7977d09ee9`. La protection contre les alias DNS partageant le même endpoint IP/port, l'arrêt sûr si DNS échoue et l'isolation des secrets/variables PG* sont intégrés.
- PR #154 : ouverte, brouillon, non fusionnée.
- PR #156 : ouverte, brouillon, non fusionnée. CI run #3440 réussie sur HEAD `6e4c27dc47b7f70c4359149ab4369a6c395428bf` : 937 tests réussis, 0 échec, 0 ignoré ; `npm ci` et `stamp-sw:check` réussis.
- Important : aucun test de restauration réelle sur instance jetable n'a encore été réalisé. La garde de sécurité du script ne prouve pas à elle seule la capacité de reprise.
- Prochaine mission : reprendre l'audit TASK-025 des services staff non encore examinés, notifications/newsletters et contrôles de rôles ; préparer séparément une recette de restauration PostgreSQL jetable.
- Aucune fusion ou déploiement par l'agent ; aucune migration réelle, aucun accès/changement Render/Neon/production, aucun secret.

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
