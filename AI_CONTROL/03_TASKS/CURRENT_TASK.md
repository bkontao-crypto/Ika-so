# Tâche en cours — TASK-038 / Lot 3 : signalements et réclamations

- Date : 09/12/2026.
- Statut : **CODE ET TESTS VALIDÉS PAR CI — PR #222 EN BROUILLON, NON FUSIONNÉE**.
- Autorisation : « Continuez avec Lot 3 » ; niveau A, sans fusion ni production.
- Base : `main`, commit `f25b01d65a60e5d70f3917f6bc36f4155de09d47` (PR #221 / Lot 2 fusionnée).
- Branche : `feat/task-038-lot3-signalements-reclamations-2026-12-09`.
- PR : https://github.com/bkontao-crypto/Ika-so/pull/222 (brouillon, non fusionnée).
- HEAD code/test validé : `e7e20286926428979afa6adb522e67240fba5631`. Les commits postérieurs modifient uniquement les documents AI_CONTROL.
- Fiche : `AI_CONTROL/03_TASKS/TASK-038_LOT3_SIGNALEMENTS_RECLAMATIONS.md`.
- Rapport : `AI_CONTROL/08_REPORTS/TASK-038_LOT3_SIGNALEMENTS_RECLAMATIONS.md`.
- Périmètre : file unique `#/complaints` pour annonces/réclamations, personnes, commentaires et avis ; filtres catégorie/statut ; suppression des panneaux concurrents dans Annonces et Confiance ; Confiance conserve justificatifs, alertes de confiance, badges et blacklist.
- Modifications réalisées : agrégation des sources via services métier ; accès Owner par module `complaints` ; actions ADMIN via délégation `complaints` et MODERATOR via `moderation` ; clôture des alertes de confiance via `requireTrustAccess` ; lectures privées `no-store` ; tests HTTP et statiques ajoutés ; matrice de couverture des routes staff synchronisée.
- Tests : CI push #48431772811 et CI PR #48431898986 réussies : npm ci, stamp-sw:check, npm test ; **1 068 tests réussis, 0 échec, 0 ignoré**.
- Point restant : revue visuelle navigateur, mobile/Android et desktop non exécutée.
- Exclusions : Lots 4 à 7 ; SQL/migrations/schéma/données ; secrets/dépendances/workflows ; Render/Neon/production ; fusion et déploiement.
- Prochaine action : revue visuelle navigateur/mobile et retours propriétaire ; aucune fusion ni mise en production.
- Lot 2 : PR #221 fusionnée par le propriétaire le 09/12/2026 à 23:12:12 UTC, commit `f25b01d65a60e5d70f3917f6bc36f4155de09d47`. CI push #48393099028 et PR #48393114362 réussies ; recette navigateur/Android non exécutée.
- Tâches précédentes : TASK-035 architecture fusionnée (PR #219) ; TASK-036 Lot 1 fusionné (PR #220) ; TASK-037 Lot 2 fusionné (PR #221).
- ROADMAP-PHASE0 : toujours partielle et suspendue ; non clôturée par TASK-035 à TASK-038.
