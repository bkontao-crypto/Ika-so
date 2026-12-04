# TASK-025 — Atomicité des opérations Trust et modération

Date : 4 décembre 2026  
Base examinée : `main`, commit `68724d0acf7404f71627188a90457c7977d09ee9`  
Branche : `fix/task-025-trust-atomicity-2026-12-04`  
PR : [#156](https://github.com/bkontao-crypto/Ika-so/pull/156), brouillon

## 1. Correctifs réalisés

- `trust.decideProof` : verrouillage de la pièce, vérification du statut, verrouillage du profil avant le contrôle du RCCM le plus récent, mise à jour du badge et écritures `ika_audit` + E09 dans la même transaction.
- `trust.revokeBadge` : cible vérifiée par `RETURNING`, mutation et journaux atomiques ; cible absente = 404.
- `trust.blacklistAdd` : ajout à la liste noire, bannissement des comptes particuliers concernés, fermeture des sessions et journaux dans une transaction.
- `trust.blacklistRemove` : suppression vérifiée et journalisée dans la même transaction ; entrée absente = 404.
- `moderation.dismissReport` : signalement inexistant = 404, déjà traité = 409 ; classement et journaux atomiques.
- `moderation.hideComment` : masquage et journaux atomiques.
- Décisions d'annonces, mise à la une, sanctions et changements de rôle : écriture E09 déplacée dans les transactions métier.
- `createModerationAudit.log` accepte désormais le client transactionnel ; injection du service dans Trust et Modération.
- Les écritures E09 correspondantes ont été retirées des routes pour éviter les doubles traces et les erreurs masquées par `.catch(() => {})`.

## 2. Tests et validation

Tests ciblés ajoutés pour :
- usage du même client transactionnel par les mutations et les deux journaux ;
- propagation d'un échec d'écriture E09 ;
- cibles inexistantes ;
- verrouillage du profil avant le contrôle du dernier RCCM.

CI push, HEAD `7890f1fe63bb0f4eceb8bf3d6f52c6f30b74ed9f`, run #3435 :
- `npm ci` : réussi ;
- `stamp-sw:check` : réussi ;
- `npm test` : **937 réussis, 0 échec, 0 ignoré**.

Les tests ciblés de cette PR utilisent des bases simulées pour contrôler le passage du client transactionnel et la propagation des erreurs. Une recette dédiée des scénarios de panne avec PostgreSQL jetable reste à compléter.

## 3. Sécurité et limites

- Aucune migration incluse dans cette PR.
- Aucune base réelle, Render, Neon ou production consultée ou modifiée.
- Aucun secret lu ; aucune donnée réelle touchée.
- Aucun merge ni déploiement.

## 4. Suite

1. Ajouter des scénarios de rollback sur PostgreSQL de test pour les opérations Trust/modération.
2. Poursuivre l'inventaire des autres actions de confiance et des appels d'audit non atomiques hors du périmètre de cette PR.
3. Examiner séparément le rôle de `ika_admin_audit` et définir la source de vérité du journal administratif avant toute migration.
4. Poursuivre la matrice HTTP positive/négative par rôle et la recette navigateur/Android.
