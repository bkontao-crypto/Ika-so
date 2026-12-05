# Relais — 05/12/2026 — TASK-030 / outbox et quotas de notifications externes

- Autorisation explicite du propriétaire : préparer le code et la migration additive outbox/quotas sur une branche dédiée ; aucune application en production ni fusion automatique.
- Niveau C en raison de la migration ; fusion et application réelle restent au propriétaire.
- Base vérifiée : main `0a466c4a537f3f500950694b9c4bcd63505cf977` ; TASK-029 PR #188 est fusionnée dans main.
- Branche : `feature/task-030-notification-outbox-quotas-2026-12-05`.
- Migration 133 et rollback prudent ajoutés ; services outbox/quotas ; notification interne et tâches externes créées atomiquement ; intégration notifier/engagement/démarrage serveur ; tests unitaires outbox, quotas et atomicité ajoutés, plus un test PostgreSQL jetable couvrant la migration et la concurrence.
- Quotas prévus : e-mail 1/heure/type/personne ; SMS 5/jour/personne, partagés par PostgreSQL.
- Outbox par canal, idempotence via notification_id+channel, SKIP LOCKED, reprise de bail, backoff et huit tentatives maximum.
- Aucun corps de message privé dans le payload ; consentement recontrôlé par le notifier ; WhatsApp Premium-only conservé.
- CI PR #189 verte sur HEAD `0fe760f7f4e8eb17fd11c5099edd65e6cab3140a` : `npm ci`, `stamp-sw:check`, 1014 tests réussis, 0 échec, 0 ignoré (run #47562045638). Aucun test local n'est revendiqué.
- Aucun merge, déploiement, migration appliquée, base réelle, fournisseur live, secret ou rétention modifiée.
- Rapport : `AI_CONTROL/08_REPORTS/2026-12-05_TASK-030_OUTBOX_QUOTAS.md`.
