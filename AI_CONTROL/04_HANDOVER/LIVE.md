# Relais — 05/12/2026 — TASK-029 / messagerie, webhooks et notifications

- Tâche autorisée niveau A par la demande explicite du propriétaire : audit et corrections ciblées sur branche dédiée.
- Branche issue du main vérifié au commit `cc2a01affaecba162f11f6444099732314e730bc` : `audit/task-029-messaging-webhooks-notifications-rebased-2026-12-05`.
- Correctifs : transactions des messages privés et de la boîte centrale ; refus de routage en cas de course ; `no-store` sur lectures personnelles ; webhook Meta renvoie 503 si l'enregistrement échoue ; liens e-mail internes corrigés.
- Règle WhatsApp : envoi strictement limité à la décision finale Premium ; aucune notification WhatsApp pour `AGENCY_SUBSCRIPTION`.
- Tests ajoutés/étendus : messagerie atomique, boîte centrale, no-store HTTP, liens notifier, relivraison webhook.
- Rapport : `AI_CONTROL/08_REPORTS/2026-12-05_TASK-029_MESSAGERIE_WEBHOOKS_NOTIFICATIONS.md`.
- CI PR #188 verte sur le HEAD code `ee6dd671e8836a3cee8b165828012c7688d7f214` : 1005 tests réussis, 0 échec, 0 ignoré ; `npm ci` et `stamp-sw:check` réussis. Le commit suivant est documentaire uniquement. PR en brouillon, non fusionnée.
- Décision métier maintenue : MODERATOR n'accède pas aux pièces d'identité des demandes annonceur ; accès ADMIN/SUPERADMIN soumis à `agencies` et permissions, et `trust.agency_badge` pour les dossiers agence.
- Garde-fous : aucune migration, aucune base de production, aucun secret, aucune rétention modifiée, aucun merge, aucun déploiement Render. PR #186 TASK-028 a été fusionnée par le propriétaire dans main au commit `cc2a01affaecba162f11f6444099732314e730bc` ; PR #187 a été fermée comme version remplacée par #188.
- Suite : vérifier la CI, corriger les échecs éventuels, puis préparer la PR TASK-029 et reprendre les écarts restants sans élargir le périmètre.
