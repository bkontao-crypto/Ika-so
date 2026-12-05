# Tâche en cours — TASK-030 / outbox et quotas de notifications externes

- Agent : ChatGPT.
- Demande et autorisation du propriétaire le 05/12/2026 : « J’autorise TASK-030, y compris la préparation de la migration additive de l’outbox et des quotas partagés, sur une branche dédiée. Aucune application en production ni fusion automatique. »
- Niveau C : migration additive préparée dans le dépôt ; le propriétaire conserve la fusion et toute application de migration. Aucune production/Neon/Render.
- Branche : `feature/task-030-notification-outbox-quotas-2026-12-05`, créée depuis `main` au commit `0a466c4a537f3f500950694b9c4bcd63505cf977` (TASK-029 PR #188 déjà fusionnée par le propriétaire).
- Migration préparée : `133_notification_outbox_quotas.sql` ; rollback prudent : `scripts/rollback/133_notification_outbox_quotas_down.sql`.
- Code : `server/services/notification-outbox.js`, `server/services/notification-quota.js`, intégration dans `server/lib/notifier.js`, `server/services/engagement.js` et `server/index.js`.
- Tests ajoutés : `test/notification-outbox.test.js`, `test/notification-outbox-atomic.test.js`, `test/notification-quota.test.js`, `test/notification-outbox-pg.test.js` (PostgreSQL jetable). CI PR #189 verte sur HEAD `0fe760f7f4e8eb17fd11c5099edd65e6cab3140a` : `npm ci` réussi, `stamp-sw:check` réussi, `npm test` 1014/1014, 0 échec, 0 ignoré (run PR #47562045638, job #145805309980 ; `npm ci` et `stamp-sw:check` réussis).
- Règles préservées : consentement et préférences recontrôlés à l'envoi ; messages privés non copiés dans le payload d'outbox ; WhatsApp réservé à la décision finale Premium ; restrictions d'accès aux pièces d'identité et rétention inchangées.
- Limite documentée : livraison au moins une fois (un doublon reste possible si le fournisseur a accepté avant une coupure du processus) ; aucune promesse d'exactly-once.
- Exclusions : aucune fusion, aucun déploiement, aucune migration appliquée, aucun accès/changement production/Neon/Render, aucun secret, aucun appel réel fournisseur, aucune purge.
- Rapport : `AI_CONTROL/08_REPORTS/2026-12-05_TASK-030_OUTBOX_QUOTAS.md`.
