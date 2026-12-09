# Relais — 09/12/2026 — TASK-038 / Lot 3 : signalements et réclamations

- Décision propriétaire : « Continuez avec Lot 3 » ; niveau A.
- Base de travail : main `f25b01d65a60e5d70f3917f6bc36f4155de09d47`, après fusion de la PR #221 (Lot 2) le 09/12/2026 à 23:12:12 UTC.
- Branche active : `feat/task-038-lot3-signalements-reclamations-2026-12-09`.
- PR #222 : https://github.com/bkontao-crypto/Ika-so/pull/222 (brouillon, non fusionnée).
- HEAD PR : `e7e20286926428979afa6adb522e67240fba5631`.
- Fiche : `AI_CONTROL/03_TASKS/TASK-038_LOT3_SIGNALEMENTS_RECLAMATIONS.md`.
- Rapport : `AI_CONTROL/08_REPORTS/TASK-038_LOT3_SIGNALEMENTS_RECLAMATIONS.md`.
- Périmètre : file unifiée `#/complaints` pour annonces/réclamations, personnes, commentaires et avis ; filtres de catégorie/statut ; suppression des doublons dans Annonces et Confiance ; séparation des alertes de confiance et des alertes programmées.
- Réalisé : agrégation API via services propriétaires ; workflow de réclamation conservé ; gardes d'accès alignées ; MODERATOR conserve `moderation`, ADMIN passe par `complaints` ; route des alertes de confiance protégée par `requireTrustAccess` ; lectures privées `no-store` ; tests HTTP/UI ajoutés ; matrice de couverture des routes staff mise à jour.
- Contrôles : le premier contrôle a échoué uniquement sur le compteur de la matrice statique (119 attendus contre 121) ; correction faite. CI push #48431772811 et PR #48431898986 en cours.
- Préservation : aucune fusion des tables ; permissions `moderation.review`, audits et règles métier conservés ; aucun endpoint générique d'écriture.
- Exclusions : aucun SQL/migration/schéma/donnée, secret, dépendance, workflow, Render, Neon, production, fusion ou déploiement.
- Prochaine action : consulter la CI du dernier commit, corriger les échecs éventuels et mettre à jour le rapport ; le propriétaire conserve la fusion.
- TASK-037 / Lot 2 : PR #221 fusionnée par le propriétaire ; commit `f25b01d65a60e5d70f3917f6bc36f4155de09d47` ; CI push #48393099028 et PR #48393114362 réussies ; aucun déploiement revendiqué.
- TASK-036 / Lot 1 : PR #220 fusionnée le 09/12/2026 à 19:43:47 UTC.
- TASK-035 : architecture documentaire validée et fusionnée (PR #219).
- ROADMAP-PHASE0 : partielle, suspendue, non clôturée.
