# TASK-027 — Contre-audit et extension progressive de la matrice HTTP staff

Date : 05 décembre 2026  
Branche : `audit/task-027-access-http-matrix-2026-12-05`  
Base : `main` au commit `d70c88f3840580a8ee91d394ee5662e6704e6817`

## Objectif
Poursuivre l'audit des contrôles d'accès en distinguant les constats historiques des protections désormais présentes dans `main`, puis étendre progressivement la preuve HTTP par rôle.

## Premier lot réalisé sur branche
- Contre-vérification des gardes SUPERADMIN/slots, MFA fail-closed, permissions financières non délégables, Premium, Badge Étoile, répertoire et sanctions.
- Ajout de deux tests HTTP ciblés dans `test/p0-security-http.test.js` :
  1. répertoire des comptes : USER/MODERATOR/ADMIN sans module users refusés ; ADMIN délégué users et SUPERADMIN autorisés ;
  2. restriction de compte : USER/ADMIN sans module moderation/ADMIN avec seul module users refusés ; MODERATOR/ADMIN délégué moderation/SUPERADMIN autorisés.
- Rapport détaillé : `AI_CONTROL/08_REPORTS/2026-12-05_TASK-027_CONTRE_AUDIT_ACCES_STAFF.md`.

## Validation
- CI de la branche : en attente au moment de la création du présent document ; ne pas déclarer les nouveaux tests réussis avant résultat.
- Tests route-level avec services simulés ; la couverture PostgreSQL/service réelle demeure distincte.
- La matrice exhaustive des 215 déclarations / 216 endpoints reste ouverte.

## Suite
1. Vérifier la CI du HEAD.
2. Poursuivre par lots la matrice HTTP, en priorité pièces privées, rôles, sanctions, paiements et exports.
3. Vérifier les services réels et les effets transactionnels/audits.
4. Synchroniser le suivi après chaque lot.

## Exclusions
Aucune fusion, aucun déploiement, aucune migration réelle, aucun accès Render/Neon/production, aucun secret consulté. Les justificatifs et leur conservation restent gelés jusqu'à validation juridique ; aucune purge.
