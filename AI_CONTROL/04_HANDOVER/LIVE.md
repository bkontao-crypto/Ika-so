# Relais IKA SÔ — 15/12/2026 — TASK-025, contrôles staff

- Dépôt : bkontao-crypto/Ika-so.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, HEAD `1487dc789f529c8fd53a3aed2f472dacc9330b87` après fusion propriétaire de PR #287.
- Branche active : `audit/task-025-account-sanctions-http-2026-12-15`.
- PR #286 fusionnée : https://github.com/bkontao-crypto/Ika-so/pull/286 (commit `fe54e3e9e8fa900d79f09137c61c6b6696eeb57e`). PR #287 fusionnée le 15/12/2026 à 03:53:41 UTC : https://github.com/bkontao-crypto/Ika-so/pull/287 (commit `1487dc789f529c8fd53a3aed2f472dacc9330b87`).
- Autorisation : EXEC-001 ACTIVE ; tests réversibles et documentation TASK-025 ; fusion réservée au propriétaire. PR #266 vers `main` reste hors périmètre.

## Derniers résultats
- PR #285 : fusionnée par le propriétaire ; test PostgreSQL du cycle de retrait ajouté ; 1 204 tests réussis, 0 échec.
- CI post-fusion #49454443143 : réussie.
- PR #286 : test HTTP de génération de lien de réinitialisation staff ; couvre délégation `users`, hiérarchie des rangs et `Cache-Control: no-store`. CI #49456773405 réussie sur test, Docker et Service Worker. Premier run en échec sur une syntaxe du test, corrigée au commit `63ec95f017c3d0b1cb867a31992d3725f2b7c22c`.

- PR #287 : CI #49458145428 réussie sur les trois jobs. Tests du journal de restauration ajoutés dans `test/owner-backups-access-http.test.js` ; aucune restauration exécutée.

## Suite exacte
1. Reprendre la matrice route→délégation→permission→service→SQL→audit, en priorisant les routes sensibles non couvertes.
2. Compléter les tests HTTP par rôle et délégation sans dupliquer les scénarios déjà fusionnés.
3. La preuve de restauration PostgreSQL reste conditionnée à une base jetable identifiée et explicitement autorisée.

## Garde-fous
Aucun code de production dans PR #286 ; aucun paiement, SMS ou lien réel ; aucune migration, opération Neon/Render/production, déploiement, fusion par l'agent ou modification de `main`.


## Lot en cours — journal de restauration
- Tests HTTP ajoutés pour `GET/POST /staff/owner/restores` : ADMIN refusé, SUPERADMIN autorisé ; vérification du SQL de journalisation et de l'audit ; aucune restauration réelle/simulée déclenchée.
- Fichier : `test/owner-backups-access-http.test.js`. Validation CI à effectuer dans la PR dédiée.


## Lot en cours — sanctions de comptes
- Test HTTP ajouté : `test/staff-account-status-http.test.js` sur `POST /staff/accounts/:id/status`.
- Matrice : USER et ADMIN sans délégation refusés ; MODERATOR délégué peut RESTRICTED mais pas BANNED ; ADMIN délégué peut BANNED un USER ; auto-sanction et rang égal refusés.
- Contrôle des écritures transactionnelles : profil, annonces masquées, sessions supprimées et deux audits ; CI à attendre dans la PR dédiée.
