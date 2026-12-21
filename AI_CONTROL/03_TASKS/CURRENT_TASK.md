# Tâche courante — suivi post-fusion TASK-016 et préparation du prochain lot fonctionnel

- Date : 20/12/2026.
- Dépôt : `bkontao-crypto/Ika-so`.
- Branche de référence/intégration : `Nouvelle/Conception_de_sponsoring`.
- Branche de travail : `fix/task-016-auto-resume-moderation-2026-12-20`.
- Autorisation : accord explicite du propriétaire du 20/12/2026 ; niveau C (migration additive 137 préparée, fusion réservée au propriétaire).
- Objectif : reprendre automatiquement une campagne payée suspendue pour `LISTING_REVIEW` lorsque son annonce est republiée, visible et non expirée, sans intervention Superadmin.
- Changements : cycle de réconciliation étendu à `LISTING_EXPIRED` et `LISTING_REVIEW` ; événement d'audit `RESUMED_LISTING_RESTORED` ; test PostgreSQL couvrant l'attente tant que l'annonce est masquée, puis la reprise et le gel du temps payé ; migration 137 et rollback préparés.
- Garde-fous : aucune modification de `main`, aucune fusion, aucun déploiement, aucune opération Render/Neon/production, aucune migration réelle, aucun paiement/SMS réel.
- État : PR #342 fusionnée par le propriétaire le 21/12/2026, commit `62b460ba8f3b1b719905082ea8d89b61349bc4bb`. CI de la PR : `test`, `docker`, `service-worker` réussis. CI post-fusion run `50920277534` : Docker et Service Worker réussis ; job `test` encore en cours au dernier contrôle.

## État de référence
- La logique précédente ne reprenait automatiquement que `LISTING_EXPIRED` ; le cas `LISTING_REVIEW` était réservé au Superadmin.
- L'utilisateur a explicitement remplacé cette exception le 20/12/2026 ; la correction est fusionnée via PR #342.
- Les PR #339, #340 et #341 de TASK-025 sont déjà intégrées sur la branche d'intégration ; le suivi antérieur qui les présentait comme ouvertes était périmé.
- PR #266 vers `main` reste ouverte et hors périmètre.


## Prochaine étape fonctionnelle identifiée
- TASK-050 conserve un moteur de ciblage d'audience à développer, non couvert par les autorisations précédentes limitées au workflow, aux interfaces et au téléversement.
- Le cahier de sponsoring mentionne des critères non sensibles (territoire, catégorie, audience et fréquence), mais la politique détaillée de ciblage n'est pas suffisamment arrêtée pour coder sans inventer de règles.
- Avant développement du moteur de ciblage, obtenir la validation du propriétaire sur ces critères et les exclusions de données sensibles.
