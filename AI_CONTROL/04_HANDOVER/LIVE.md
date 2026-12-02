# Carte de relais — IKA SÔ

- Statut : TASK-023 / corrections P0 — EN COURS, PR #134 en brouillon.
- Option C Agence : statut AGENCY seulement si la dernière demande Agence est approuvée ET le justificatif le plus récent accepté côté serveur.
- Corrections P0 : droits Premium/Badge Étoile cloisonnés, permissions financières non délégables, slots Superadmin contrôlés, MFA fail-closed, restauration protégée, migration 117 préparée mais non exécutée.
- P0-05 : les profils publics, statistiques, centre Premium, import, abonnements et contact centralisé utilisent la double validation. Un nouveau RCCM invalide l'ancien statut ; les avantages d'abonnement sont maintenant aussi bloqués si la dernière demande Agence est en attente.
- Tests ciblés ajoutés/ajustés : catégories Option C, centre Premium, profil public, remplacement RCCM, accès HTTP, cycle PostgreSQL TASK-016 et politique téléphone Premium.
- Branche : fix/p0-security-2026-12-02 ; PR #134 : https://github.com/bkontao-crypto/Ika-so/pull/134.
- Dernier head observé : 548906927f22d27b00a8201ce77481bd51d9816a. CI #2642 sur un head antérieur a échoué avec cinq tests ; les corrections correspondantes sont dans la branche. CI #2657/#2658 sur le head précédent 2ab52 : npm ci + stamp-sw:check OK, npm test en cours au dernier contrôle. La CI du head courant reste à confirmer.
- Restent ouverts : matrice HTTP exhaustive des 215 routes staff ; revue des Superadmin historiques ; contrôle opérationnel de MFA_ENCRYPTION_KEY sans lecture de secret ; APDP P0-07 ; restauration réelle sur instance jetable ; recette navigateur/Android.
- Garde-fous : aucune fusion, aucun déploiement, aucune migration réelle, aucun accès/changement Neon, Render ou production. L'utilisateur conserve la fusion et le déploiement.
