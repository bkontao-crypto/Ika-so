# Carte de relais — IKA SÔ

- Statut : TASK-023 / corrections P0 — EN COURS, PR #134 en brouillon.
- Décision métier : Option C pour les comptes Agence. AGENCY exige une demande Agence approuvée et le justificatif accepté ; le statut déclaré seul n'accorde aucun privilège.
- Cahier des charges v1.1, cahier d'ordonnance et suivi mis à jour dans la branche de correction.
- Corrections P0 présentes : séparation des rôles/délégations Premium et Badge Étoile, droits financiers non délégables, protection des slots Superadmin, MFA fail-closed, garde-fous de restauration, migration 117 préparée mais non exécutée.
- P0-05 : double validation appliquée côté serveur aux abonnements/imports/certification ; remplacement d'un RCCM invalide l'ancienne vérification ; profil public, centre Premium et statistiques n'affichent plus le statut Agence vérifiée avant approbation + justificatif accepté. Helper métier partagé et tests unitaires ajoutés.
- Branche : fix/p0-security-2026-12-02 ; PR #134 : https://github.com/bkontao-crypto/Ika-so/pull/134.
- Head observé : 21b846528441c9f052630617edb43556e952b703. CI #2641 (push) et #2642 (PR) : npm ci et stamp-sw:check réussis ; npm test en cours au dernier contrôle. Ne pas déclarer la CI complète tant que les deux résultats ne sont pas terminés.
- Restent ouverts : matrice HTTP exhaustive des 215 routes staff ; revue des Superadmin historiques ; vérification opérationnelle de MFA_ENCRYPTION_KEY sans lire de secret ; APDP P0-07 ; vraie restauration sur instance jetable ; recette navigateur/Android.
- Garde-fous : aucun merge, déploiement, migration réelle, accès/changement Neon ou Render, production ou activation commerciale. L'utilisateur conserve la fusion et le déploiement.
