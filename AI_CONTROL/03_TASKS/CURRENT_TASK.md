# Tâche courante — TASK-050 : publicité V1, soumission et modération

- Date : 13/12/2026.
- Base : `Nouvelle/Conception_de_sponsoring` ; migration précédente vérifiée : 134.
- Autorisation : niveau C accordé explicitement le 13/12/2026 pour créer la migration additive 135 et ses tests PostgreSQL isolés.
- Branche : `task/task-050-publicite-soumission-moderation-2026-12-13`.
- PR cible : `Nouvelle/Conception_de_sponsoring` exclusivement.
- Statut : EN COURS — implémentation du schéma de revue publicitaire et tests PostgreSQL isolés.
- Référence : `AI_CONTROL/03_TASKS/TASK-050_PUBLICITE_SOUMISSION_MODERATION.md`.
- Registre d'autorisation : `AI_CONTROL/09_DECISIONS/APPROVALS.md`.

## Périmètre actif

Créer le support persistant du cycle de revue des campagnes commerciales SPONSORED : dossiers versionnés, états de soumission et de décision, recours, échéance de recours à 48 heures, séparation du modérateur de recours, historique append-only. Les services, routes et interfaces du parcours seront traités dans les étapes suivantes, sans activer les produits.

## Garde-fous

Migration additive 135 uniquement ; rollback qui refuse toute suppression si des dossiers/événements existent. Tests via `DATABASE_URL_TEST` avec création d'une base jetable dont le nom comporte `test`. Aucun accès Neon/Render/production, aucune exécution de migration réelle, aucun déploiement, paiement ou activation commerciale. Aucune fusion par l'agent ; PR vers la branche de test uniquement.

## Prochaine action exacte

Créer migration 135, rollback 135 et test d'intégration PostgreSQL ; ouvrir une PR brouillon vers `Nouvelle/Conception_de_sponsoring`, puis lire les résultats du CI sur le SHA exact.
