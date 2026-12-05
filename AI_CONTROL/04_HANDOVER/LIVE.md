# Relais IKA SÔ — mise à jour du 05/12/2026 (reprise du lot 5 de TASK-025)

- PR #150 fusionnée par le propriétaire le 05/12/2026 à 16:05:26 UTC, HEAD `51ac78f63fa2540c9ece9875e54f5b46d42a416e` ; les deux contrôles `test` de ce HEAD ont réussi (nombre de tests non relevé ici). Cette mise à jour remplace les mentions « CI #150 en cours » plus bas.
- PR #151 (revue des gardes de services, lot 5) : conflit de fusion avec `main` sur `CURRENT_TASK.md` et `Important/SUIVI.md`. Son contenu est repris sur la branche `audit/task-025-services-batch-5-reprise-2026-12-05`, issue de `main`. PR en brouillon, non fusionnée ; la fermeture de #151 revient au propriétaire.
- Revue statique des gardes de 18 services (lots 5 et 6) consignée dans `docs/etape-0/MATRICE_ROUTES_STAFF_DELEGUEES_2026-12-02.md`. Aucune absence de garde staff confirmée dans les méthodes d'administration examinées ; revue non exhaustive, tests HTTP par rôle restant à réaliser.
- Poursuite : services staff restants, tests HTTP par rôle des 216 endpoints runtime, réessais et quotas de `server/lib/notifier.js`.
- Aucun accès Render/Neon/production, aucun secret, aucune sauvegarde/restauration réelle, aucune migration ni déploiement. Fusion réservée au propriétaire.

---

# Carte de relais — IKA SÔ

## Mission active — TASK-025 (04/12/2026)
- PR #147 fusionnée par le propriétaire : garde DNS/IP/port anti-production et isolation des identifiants PostgreSQL.
- PR #148 brouillon, CI #3282/#3283 réussies : réservation newsletter libérée si la lecture des abonnés échoue.
- PR #149 brouillon, CI #3286/#3287 réussies : réservations e-mail/SMS libérées après échec fournisseur ; limites conservées après succès.
- PR #150 brouillon, branche fix/task-025-pin-restore-endpoint-2026-12-04 : prévention du DNS rebinding via PGHOSTADDR épinglé sur l'adresse vérifiée ; isolation de PGHOSTADDR hérité dans backup.sh et les outils non connectés.
- CI PR #150 : premières exécutions ont signalé des défauts de fixtures/tests, corrigés ; exécution du HEAD actuel en cours.
- Aucun accès Render/Neon/production, aucun secret réel, aucune sauvegarde/restauration réelle, aucune migration, aucun déploiement. Fusion réservée au propriétaire.
- Suite : confirmer la CI #150, puis poursuivre la revue des services staff restants et la couverture HTTP par rôle.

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
