# Tâche courante — TASK-025 : couverture HTTP des opérations staff sensibles

- Date : 15/12/2026.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, commit de départ vérifié `41545d8386816bf9bc3cfc43c0d0d854423207b4` (PR #277 fusionnée).
- Branche de travail dédiée : `audit/task-025-sensitive-routes-followup-2026-12-15`.
- Autorisation : EXEC-001 ACTIVE ; TASK-025 déjà autorisée pour corrections réversibles, tests et documentation. Fusion réservée au propriétaire.
- Statut : EN COURS — couverture HTTP supplémentaire des routes de modération des avis et campagnes sponsorisées ; matrice complète et restauration PostgreSQL jetable restent à traiter.
- Un seul agent écrivain sur cette tâche.

## Périmètre de cette étape
Ajouter des tests HTTP positifs/négatifs pour les routes staff sensibles non encore représentées dans `test/p0-security-http.test.js`, sans changer les règles métier ni les migrations. Priorité au parcours de modération des campagnes sponsorisées et des avis.

## Constats initiaux
- PR #276 (visites et portefeuille de notifications) fusionnée ; CI #49439615804 réussie sur test, Docker et Service Worker.
- PR #277 (réconciliation TASK-050) fusionnée par le propriétaire ; CI #49440986041 réussie sur les trois jobs.
- PR #266 vers `main` reste ouverte et intacte ; aucun autre PR ouvert vers la branche de test au démarrage.
- Les routes de modération des campagnes sponsorisées et les actions HTTP de modération des avis ne disposaient pas encore de scénarios P0 HTTP dédiés, alors que des tests service existaient pour les avis.
- Aucune vulnérabilité n'est présumée : il s'agit d'un manque de couverture à vérifier par tests.

## Étapes
- [x] Vérifier LIVE, CURRENT_TASK, règles de travail, ordre permanent, autorisations et PR ouvertes.
- [x] Créer une branche dédiée depuis le commit fusionné de la PR #277.
- [x] Ajouter deux tests HTTP rôle/module/permission couvrant six opérations de modération des avis et campagnes sponsorisées.
- [ ] Exécuter les tests ciblés et CI.
- [ ] Actualiser la fiche TASK-025 et le relais.

## Exclusions
Aucune migration, opération réelle de sauvegarde/restauration, accès ou changement Render/Neon/production, secret, paiement/SMS réel, déploiement, fusion par l'agent ou modification de `main`.
