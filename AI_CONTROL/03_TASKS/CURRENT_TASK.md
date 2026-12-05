# Tâche en cours — TASK-029 / messagerie privée, webhooks et notifications ciblées

- Agent : ChatGPT.
- Demande du propriétaire le 05/12/2026 : auditer la messagerie privée, les webhooks et les notifications ciblées, en conservant la restriction actuelle d'accès aux pièces d'identité annonceur.
- Niveau A : corrections réversibles, tests, documentation, branche dédiée et PR. Aucune fusion sans clic du propriétaire.
- Branche : `audit/task-029-messaging-webhooks-notifications-rebased-2026-12-05`, créée depuis `main` au commit `cc2a01affaecba162f11f6444099732314e730bc`.
- Rapport : `AI_CONTROL/08_REPORTS/2026-12-05_TASK-029_MESSAGERIE_WEBHOOKS_NOTIFICATIONS.md`.
- Correctifs poussés : transactions messagerie ; garde anti-course boîte centrale ; `no-store` des lectures personnelles ; 503 Meta si la persistance échoue ; liens internes notifier.
- Correctif métier complémentaire : WhatsApp est réservé à `PREMIUM` final ; `AGENCY_SUBSCRIPTION` ne déclenche plus WhatsApp.
- Tests ajoutés/étendus : `messaging-atomic`, `contact-central-desk`, `notifier-retry`, `p0-security-http`, `whatsapp-inbox-db`.
- CI verte sur le HEAD précédent (1005/1005 tests). Correctif WhatsApp Premium-only poussé après ce contrôle ; CI finale en attente. PR en brouillon, non fusionnée.
- Exclusions : aucune migration, aucun changement production/Neon/Render, aucun secret, aucune fusion, aucun déploiement, aucune purge ou modification de rétention.
- Décision maintenue : MODERATOR refusé pour les pièces d'identité des demandes annonceur ; ADMIN/SUPERADMIN selon module `agencies` et permissions ; documents AGENCE avec `trust.agency_badge`.
- Limites ouvertes : outbox durable et quotas multi-instance pour canaux externes ; médias/vocaux/groupes et autres capacités de messagerie de l'ordonnance ; politique de conservation WhatsApp à cadrer légalement.
