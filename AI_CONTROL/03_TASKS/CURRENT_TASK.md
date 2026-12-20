# Tâche courante — TASK-016 : reprise automatique après rétablissement d'une annonce modérée

- Date : 20/12/2026.
- Dépôt : `bkontao-crypto/Ika-so`.
- Branche de référence/intégration : `Nouvelle/Conception_de_sponsoring`.
- Branche de travail : `fix/task-016-auto-resume-moderation-2026-12-20`.
- Autorisation : accord explicite du propriétaire du 20/12/2026 ; niveau C (migration additive 137 préparée, fusion réservée au propriétaire).
- Objectif : reprendre automatiquement une campagne payée suspendue pour `LISTING_REVIEW` lorsque son annonce est republiée, visible et non expirée, sans intervention Superadmin.
- Changements : cycle de réconciliation étendu à `LISTING_EXPIRED` et `LISTING_REVIEW` ; événement d'audit `RESUMED_LISTING_RESTORED` ; test PostgreSQL couvrant l'attente tant que l'annonce est masquée, puis la reprise et le gel du temps payé ; migration 137 et rollback préparés.
- Garde-fous : aucune modification de `main`, aucune fusion, aucun déploiement, aucune opération Render/Neon/production, aucune migration réelle, aucun paiement/SMS réel.
- État : code et documentation poussés sur la branche de travail ; tests et CI à vérifier sur le HEAD final ; PR à ouvrir après revue du diff.

## État de référence
- La logique précédente ne reprenait automatiquement que `LISTING_EXPIRED` ; le cas `LISTING_REVIEW` était réservé au Superadmin.
- L'utilisateur a explicitement remplacé cette exception le 20/12/2026.
- Les PR #339, #340 et #341 de TASK-025 sont déjà intégrées sur la branche d'intégration ; le suivi antérieur qui les présentait comme ouvertes était périmé.
- PR #266 vers `main` reste ouverte et hors périmètre.
