# Relais IKA SÔ — 21/12/2026 — post-fusion TASK-016 et suite fonctionnelle

## Mise à jour — 22/12/2026 — limite des deux Superadmin
- Branche `securite/limite-deux-superadmin` (depuis `13cc81f2`). Migration additive 138 : la base refuse un Superadmin sans emplacement ; retour arrière dans `scripts/rollback/`.
- Tests : 1314/1316 (les 2 échecs viennent du bac à sable, hooks Git ignorés). Des jeux d'essai ont été adaptés à la règle.
- Non fait : push, PR, CI, fusion, déploiement.

## Mise à jour — 21/12/2026 — intégration de `main` dans la branche de sponsoring
- Branche locale `integration/main-vers-sponsoring-2026-12-21` : `main` (`cc876c40`) fusionné dans `Nouvelle/Conception_de_sponsoring` (`ecdee95a`). Accord du propriétaire : préparer et tester, sans fusion. Niveau C (la migration 136 arrive avec `main`).
- Conflits résolus : `listing.js` (les deux changements), `server/services/index.js` (union des services), `test/i18n.test.js` (version sponsoring), `SUIVI_EXECUTION.md` (les deux), `sw.js` (empreinte recalculée).
- Tests locaux (PostgreSQL 16) : 1313/1315. Les 2 échecs (`pre-commit-hook.test.js`) viennent du bac à sable, qui ignore les hooks Git.
- Non fait : push, PR, CI GitHub, recette navigateur, déploiement.

## État actuel
- Tâche active : extension de la reprise automatique des campagnes payées après rétablissement d'une annonce suspendue par modération.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`.
- Branche de travail : `fix/task-016-auto-resume-moderation-2026-12-20`.
- Le propriétaire a confirmé le 20/12/2026 que la reprise doit être automatique après rétablissement et validation de l'annonce comme publiable, sans intervention Superadmin.
- Code modifié : `server/services/listing-expiry.js` ; le cycle automatique traite désormais les causes `LISTING_EXPIRED` et `LISTING_REVIEW`, seulement si l'annonce est publiée, visible et non expirée.
- Test PostgreSQL modifié : `test/agency-subscriptions-service-pg.test.js` ; vérifie que l'annonce masquée ne déclenche aucune reprise, puis que la campagne reprend automatiquement après rétablissement et que le temps payé est prolongé.
- Migration additive 137 et rollback conservateur préparés pour l'événement d'audit distinct `RESUMED_LISTING_RESTORED`.
- PR #342 fusionnée par le propriétaire le 21/12/2026, commit `62b460ba8f3b1b719905082ea8d89b61349bc4bb`. CI de PR verte sur `test`, `docker`, `service-worker`. CI post-fusion run `50920277534` : Docker et Service Worker verts ; job `test` encore en cours au dernier contrôle.
- Aucun test local ni contrôle CI n'est revendiqué avant vérification du HEAD final.
- La recette visuelle/navigateur reste reportée à la phase finale.

## Garde-fous
- Aucun changement sur `main`, aucune fusion, aucun déploiement.
- Aucune opération Render/Neon/production ; migration non exécutée sur base réelle.
- Aucune donnée réelle, aucun secret, aucun paiement/SMS réel.
- Niveau C : fusion réservée au propriétaire.


## Suite
- Le prochain lot fonctionnel repéré est le ciblage d'audience TASK-050. Les autorisations TASK-050 déjà consignées couvrent le workflow, les interfaces et le téléversement, mais pas encore la politique détaillée du moteur de ciblage.
- Le cahier publicitaire prévoit des critères non sensibles de territoire, catégorie, audience et fréquence. Obtenir la validation de ces critères et des exclusions avant d'implémenter des règles de diffusion.
- TASK-015 étape 4 reste une recette navigateur/mobile reportée à la phase de validation finale ; les commissions restent bloquées jusqu'à avis juridique professionnel au Mali et décision explicite.
