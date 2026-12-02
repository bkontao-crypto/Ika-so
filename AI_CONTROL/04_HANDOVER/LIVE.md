# Carte de relais — IKA SÔ

- Statut : TASK-023 / corrections P0 — EN COURS, PR #134 en brouillon.
- Option C Agence : catégorie AGENCY seulement si la dernière demande Agence est approuvée ET le justificatif le plus récent accepté côté serveur.
- Corrections P0 : cloisonnement Premium/Badge Étoile, droits financiers non délégables, slots Superadmin, MFA fail-closed, restauration protégée, migration 117 préparée mais non exécutée.
- P0-05 : double validation propagée aux abonnements, imports, profil public, annuaire, centre Premium, statistiques et contact. Un nouveau RCCM invalide l'ancien statut ; benefitsFor refuse désormais les avantages si l'agence perd son statut.
- Routes de comptes : GET /staff/accounts et POST /staff/accounts/:id/status alignées sur le module moderation ; service exige moderation.review / moderation.restrict. Tests HTTP couvrent USER, MODERATOR, ADMIN sans délégation, ADMIN délégué et SUPERADMIN.
- Branche : fix/p0-security-2026-12-02 ; PR #134 : https://github.com/bkontao-crypto/Ika-so/pull/134.
- Head documentaire observé : 141c27bae0f2419c5a70f7de95c15bf9738fc35c. CI #2683 (push) en attente au dernier contrôle ; tests complets encore non validés sur ce head.
- Restent ouverts : matrice HTTP complète des 215 routes staff ; revue des Superadmin historiques ; contrôle opérationnel MFA_ENCRYPTION_KEY sans lecture de secret ; APDP P0-07 ; restauration réelle sur instance jetable ; recette navigateur/Android.
- Garde-fous : aucune fusion, aucun déploiement, aucune migration réelle, aucun accès/changement Neon, Render ou production. L'utilisateur conserve la fusion et le déploiement.
