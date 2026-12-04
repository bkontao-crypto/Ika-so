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


## Mise à jour du 4 décembre 2026 — TASK-025 / atomicité Trust et modération
- PR #155 en brouillon : https://github.com/bkontao-crypto/Ika-so/pull/155 ; branche `fix/task-025-trust-moderation-atomic-2026-12-04`.
- Mutations et audit `ika_audit` regroupés dans une même transaction pour `trust.decideProof`, `revokeBadge`, `blacklistAdd/remove`, `closeAlert`, `dismissCommentReports`, `moderation.dismissReport` et `hideComment`.
- Vérification des lignes affectées par `RETURNING` ; cibles absentes refusées ; les erreurs d'audit remontent afin que la transaction soit annulée.
- Tests ciblés ajoutés pour les erreurs d'audit et l'absence de cible. Ils vérifient le passage du client transactionnel et la propagation de l'erreur. Les tests PostgreSQL réels de rollback et de concurrence restent à ajouter.
- CI pull_request #3357 / run `47357081102` en cours sur HEAD `a64f8acb87902affbe342dd2741ff77bc83c5218` au dernier contrôle ; résultat final à confirmer.
- Aucun merge, déploiement, accès Render/Neon/production ni migration réelle. Le propriétaire garde la fusion.


## Extension du lot — journal E09 dans les transactions (04/12/2026)
- PR #155 étendue : les actions Trust/modération écrivent maintenant `ika_audit` ET `ika_moderation_audit` dans la transaction métier ; réglages Superadmin inclus.
- Le service E09 accepte le client transactionnel ; `createServices` injecte le service dans Trust, modération et réglages Superadmin.
- Les 9 appels E09 de `server/routes/index.js` exécutés après mutation et masquant les erreurs avec `.catch(() => {})` ont été supprimés. Les routes s'appuient désormais sur l'audit écrit dans la transaction du service.
- Tests ajoutés/actualisés pour les échecs du journal E09 et des réglages Superadmin, ainsi que l'adaptation des tests de décision RCCM au verrouillage transactionnel.
- Limite : les tests transactionnels ajoutés sont des tests de contrat avec transaction simulée ; les tests PostgreSQL réels de rollback et de concurrence restent à faire.
- PR #155 : https://github.com/bkontao-crypto/Ika-so/pull/155 ; aucun merge, aucun déploiement ni accès production.


## Validation finale — PR #155 / audit transactionnel Trust et modération (04/12/2026)
- CI pull_request #3404 / run `47358617879` réussie sur HEAD `eee54a9cc22e584ed3404ffc96d52f9914b121ba`.
- `npm ci` réussi ; `npm run stamp-sw:check` réussi ; `npm test` : 936 réussis, 0 échec, 0 ignoré.
- La CI couvre les tests de panne des journaux `ika_audit` et E09, la transaction de réglages Superadmin, les décisions RCCM et la régression routes/services.
- PR #155 reste en brouillon, ouverte, non fusionnée et mergeable. Aucun déploiement, aucune migration réelle, aucun accès Render/Neon/production.
