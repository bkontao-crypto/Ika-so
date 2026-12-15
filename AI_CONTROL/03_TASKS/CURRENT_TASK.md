# Tâche courante — TASK-050 : réconciliation du suivi publicitaire

- Date : 15/12/2026.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, HEAD vérifié `5096c3eb324a3ac9b775206bd6b899a25a888a27`.
- Branche dédiée : `docs/task-050-tracking-reconciliation-2026-12-15`.
- Autorisation : niveaux A déjà consignés pour le suivi TASK-050 et EXEC-001 ACTIVE pour les corrections réversibles/documentaires ; aucun périmètre de migration ou de production ajouté.
- Statut : EN COURS — correction documentaire des états périmés après fusion des PR #268, #269 et #270 ; ajout de la tâche TASK-050 manquante au backlog.
- Un seul agent écrivain sur cette tâche.

## Périmètre
Réconcilier la fiche TASK-050, le backlog, CURRENT_TASK et LIVE avec les PR réellement fusionnées et les résultats CI vérifiés. Ne modifier aucun code applicatif, migration, donnée, règle métier ou configuration.

## Constat confirmé
- PR #268, #269 et #270 fusionnées dans la branche de test ; leurs jobs CI sont réussis.
- Le téléversement direct JPEG/PNG/WebP et le formulaire simplifié ont été livrés par PR #269 : les mentions contraires étaient obsolètes.
- La PR #271 appartient à TASK-051 ; sa recette desktop/mobile reste à faire.
- Q41 reste indécidée ; le ciblage d'audience et les moteurs commerciaux vidéo/carrousel/téléphone/WhatsApp ne sont pas déclarés livrés.
- PR #266 vers `main` reste ouverte et intacte.

## Étapes
- [x] Relire les règles de démarrage, le verrou courant, l'autorisation et l'état des PR.
- [x] Vérifier les résultats CI des PR #268, #269 et #270.
- [x] Mettre à jour la fiche TASK-050 et le backlog.
- [ ] Vérifier le diff et la CI de la PR documentaire.

## Exclusions
Aucun code applicatif, SQL/migration, donnée, secret, changement de permission, Render, Neon, production, déploiement, paiement réel ou fusion par l'agent. Aucun changement de `main`.
