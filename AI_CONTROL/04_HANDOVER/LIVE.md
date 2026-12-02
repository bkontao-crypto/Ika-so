# Carte de relais — IKA SÔ

- Statut : TASK-023 / corrections P0 — EN COURS, PR #134 en brouillon.
- Décision métier : Option C pour les comptes Agence. Un compte déclaré Agence reste « En attente de vérification » ; la catégorie AGENCY exige une demande Agence approuvée ET un justificatif accepté côté serveur.
- Cahier des charges v1.1, cahier d'ordonnance, SUIVI_EXECUTION et registre de décision actualisés dans la branche de correction.
- Corrections P0 de sécurité présentes dans la PR : séparation des rôles/délégations Premium et Badge Étoile, verrouillage des permissions financières sensibles, contrôle des slots Superadmin, MFA fail-closed et garde-fous du script de restauration. Migration 117 préparée mais non exécutée.
- P0-05 : logique serveur et tests HTTP ciblés présents ; l'écran annonceur affiche maintenant les états distincts « en attente de vérification » et « Agence vérifiée » uniquement après double validation. Tests unitaires d'état UI ajoutés.
- Branche : fix/p0-security-2026-12-02 ; PR #134 : https://github.com/bkontao-crypto/Ika-so/pull/134.
- Dernière CI confirmée avant les derniers changements : workflow #2471 réussi, 861 tests. Une nouvelle CI est attendue sur le head actualisé ; ne pas déclarer le dernier head validé avant lecture de son résultat.
- Restent ouverts : matrice HTTP exhaustive des 215 routes staff, revue des comptes/attributions Superadmin historiques, vérification opérationnelle de la clé MFA, validation APDP P0-07, vrai cycle de restauration sur instance jetable et recette navigateur/Android de l'écran Agence.
- Garde-fous : aucun merge, déploiement, migration réelle, accès/changement Neon ou Render, production ou activation commerciale. L'utilisateur conserve la fusion et le déploiement.
