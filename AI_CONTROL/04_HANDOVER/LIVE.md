# Relais IKA SÔ — 20/12/2026 — TASK-016 / reprise automatique après modération

## État actuel
- Tâche active : extension de la reprise automatique des campagnes payées après rétablissement d'une annonce suspendue par modération.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`.
- Branche de travail : `fix/task-016-auto-resume-moderation-2026-12-20`.
- Le propriétaire a confirmé le 20/12/2026 que la reprise doit être automatique après rétablissement et validation de l'annonce comme publiable, sans intervention Superadmin.
- Code modifié : `server/services/listing-expiry.js` ; le cycle automatique traite désormais les causes `LISTING_EXPIRED` et `LISTING_REVIEW`, seulement si l'annonce est publiée, visible et non expirée.
- Test PostgreSQL modifié : `test/agency-subscriptions-service-pg.test.js` ; vérifie que l'annonce masquée ne déclenche aucune reprise, puis que la campagne reprend automatiquement après rétablissement et que le temps payé est prolongé.
- Migration additive 137 et rollback conservateur préparés pour l'événement d'audit distinct `RESUMED_LISTING_RESTORED`.
- Prochaine action : relire le diff, vérifier la numérotation et les contrôles CI, corriger les échecs, puis ouvrir une PR ciblant exclusivement la branche d'intégration.
- Aucun test local ni contrôle CI n'est revendiqué avant vérification du HEAD final.
- La recette visuelle/navigateur reste reportée à la phase finale.

## Garde-fous
- Aucun changement sur `main`, aucune fusion, aucun déploiement.
- Aucune opération Render/Neon/production ; migration non exécutée sur base réelle.
- Aucune donnée réelle, aucun secret, aucun paiement/SMS réel.
- Niveau C : fusion réservée au propriétaire.
