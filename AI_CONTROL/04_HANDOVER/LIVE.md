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

## Travail complémentaire — TASK-021 (04/12/2026)
- Reprise autorisée par directive explicite du propriétaire ; branche fraîche `feat/task-021-centre-superadmin`, issue du `main` actuel.
- Quatre commandes centralisées, onze réglages en lecture seule, six familles, états actifs non vérifiés ; file des alertes quotidiennes suspendue sans perte lorsque le réglage global est OFF.
- Tests adaptés/ajoutés ; CI et recette restent à contrôler. PR à préparer. Aucun merge, déploiement ni changement de production.
- Fiche : `AI_CONTROL/03_TASKS/TASK-021_CENTRE_SUPERADMIN_HYBRIDE.md`.
