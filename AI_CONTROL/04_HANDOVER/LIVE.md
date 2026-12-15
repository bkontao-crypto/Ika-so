# Relais IKA SÔ — 15/12/2026 — TASK-025, contrôles staff

- Dépôt : bkontao-crypto/Ika-so.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, HEAD `55cd97dfaa84418ee5309c1cc45a9222d42290a2` après fusion propriétaire de PR #285.
- Branche active : `audit/task-025-staff-reset-link-http-2026-12-15`, HEAD `5c422a5587a87de3769fe730122343c683d0e603`.
- PR #286 ouverte en brouillon : https://github.com/bkontao-crypto/Ika-so/pull/286.
- Autorisation : EXEC-001 ACTIVE ; tests réversibles et documentation TASK-025 ; fusion réservée au propriétaire. PR #266 vers `main` reste hors périmètre.

## Derniers résultats
- PR #285 : fusionnée par le propriétaire ; test PostgreSQL du cycle de retrait ajouté ; 1 204 tests réussis, 0 échec.
- CI post-fusion #49454443143 : réussie.
- PR #286 : test HTTP de génération de lien de réinitialisation staff ; couvre délégation `users`, hiérarchie des rangs et `Cache-Control: no-store`. CI à contrôler.

## Suite exacte
1. Vérifier la CI de PR #286 et corriger toute défaillance de test.
2. Après fusion par le propriétaire, reprendre la matrice route→délégation→permission→service→SQL→audit, en priorisant les routes sensibles non couvertes.
3. La preuve de restauration PostgreSQL reste conditionnée à une base jetable identifiée et explicitement autorisée.

## Garde-fous
Aucun code de production dans PR #286 ; aucun paiement, SMS ou lien réel ; aucune migration, opération Neon/Render/production, déploiement, fusion par l'agent ou modification de `main`.
