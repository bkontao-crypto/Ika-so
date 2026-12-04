# Carte de relais — IKA SÔ

## Mission active — TASK-025 / newsletter et notifications (04/12/2026)
- PR #147 fusionnée par le propriétaire ; garde anti-production de restauration PostgreSQL intégrée.
- PR #148 en brouillon : corrige le verrou de newsletter qui restait actif après un échec de lecture des abonnés, avant tout envoi.
- Fichiers code : server/services/stats.js, test/newsletter-send.test.js.
- Tests ajoutés : réservation libérée en cas d'erreur de lecture ; erreur initiale préservée si la libération échoue.
- CI PR #148 : à vérifier sur le HEAD final.
- Branche de travail : fix/task-025-newsletter-reservation-2026-12-04.
- Aucun e-mail réel, aucun accès Render/Neon/production, aucun secret, aucune migration, aucune fusion ni aucun déploiement.
- Prochaine action : lire la CI de PR #148, corriger les échecs éventuels, puis auditer les réessais et quotas de server/lib/notifier.js.

## Livraison TASK-025 — notifications hors site (04/12/2026)
- PR #163 ouverte en brouillon vers `main` : https://github.com/bkontao-crypto/Ika-so/pull/163.
- Corrige le nom de marque dans le modèle e-mail `MESSAGE`, isole les erreurs e-mail/SMS/WhatsApp, libère les quotas après échec fournisseur et évite les journaux contenant des données personnelles ou du contenu privé.
- Tests ajoutés dans `test/notifier-retry.test.js` : reprises e-mail/SMS, indépendance des canaux, texte e-mail sans corps privé, panne WhatsApp et logger, absence de fuite dans les journaux.
- Rapport : `AI_CONTROL/08_REPORTS/2026-12-04_TASK-025_NOTIFIER_CHANNEL_ISOLATION.md`.
- CI sur le HEAD final `88d04ac58446970966162e975ce248fd20e9f864` : workflow #3535 en attente au dernier contrôle ; les workflows précédents sont en cours. Ne pas déclarer la suite complète réussie avant le résultat du HEAD final.
- Limite identifiée : quotas conservés en mémoire du processus ; pas de coordination multi-instance. Une persistance partagée nécessiterait une conception et migration distinctes.
- Aucun message réel, aucune migration, aucune fusion, aucun déploiement, aucun accès Render/Neon/production.

## Addendum CI — correction PR #163 (04/12/2026)
- Cause du contrôle en échec : le test WhatsApp utilisait une fixture avec `whatsapp_enabled: false`, donc le réglage `whatsappOn()` n'était jamais exécuté ; le test attendait à tort `error: true`.
- Correction : fixture activée pour le consentement WhatsApp ; le test exerce maintenant réellement l'échec de lecture du réglage sans empêcher e-mail/SMS.
- Vérification GitHub Actions du HEAD `41b3d9cef6439b1025be227549243ffd0a44f6c5`, run #3670 : `npm ci` OK, `stamp-sw:check` OK, `npm test` OK ; job terminé avec succès.
- Aucun envoi réel, aucune migration, aucun merge ni déploiement. PR reste en brouillon.
