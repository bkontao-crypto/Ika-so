# TASK-027 — Contre-audit et extension progressive de la matrice HTTP staff

Date : 06 décembre 2026  
Branche active : `audit/task-027-staff-role-http-2026-12-06`  
Base : `main` au commit `f251f196366c0bba1f2228d4208dfcc9f135498a`

## Objectif
Distinguer les protections déjà intégrées des risques historiques et étendre la couverture HTTP par rôle sur les routes staff sensibles.

## Lots réalisés
- Contre-audit initial des protections SUPERADMIN/slots, MFA fail-closed, permissions financières non délégables, Premium, Badge Étoile, répertoire des comptes et sanctions.
- Tests HTTP ciblés déjà présents pour le répertoire des comptes et les restrictions de compte.
- 06/12 : ajout d'un test HTTP pour `POST /staff/accounts/:id/role`. USER, MODERATOR et ADMIN doivent être refusés ; SUPERADMIN est autorisé à atteindre le service. Les invariants du service (slots, dernier titulaire, verrou et audit) restent couverts par des tests séparés.
- Rapport détaillé : `AI_CONTROL/08_REPORTS/2026-12-05_TASK-027_CONTRE_AUDIT_ACCES_STAFF.md`.

## Validation
- Commit test initial : `34b751ce25e6f10e7c4d46355afdc83cd6acc5c7`.
- CI sur le HEAD final : en attente de déclenchement/résultat ; aucun test local n'est revendiqué.
- Test HTTP avec services simulés : prouve l'assemblage des gardes route/service, pas les accès SQL réels.
- Matrice exhaustive des 215 déclarations / 216 endpoints : toujours ouverte.

## Suite
1. Ouvrir une PR brouillon pour déclencher/observer la CI sur le HEAD complet.
2. Vérifier le résultat des tests et corriger toute régression.
3. Poursuivre la matrice HTTP par lots, prioritairement pièces privées, sanctions, paiements et exports.
4. Compléter la comparaison route → gate Owner → permission → garde de service → effet SQL → audit.
5. Synchroniser les matrices et le suivi après chaque lot.

## Exclusions
Aucune fusion, aucun déploiement, aucune migration réelle, aucun accès Render/Neon/production, aucun secret, aucune opération réelle fournisseur, aucune purge.