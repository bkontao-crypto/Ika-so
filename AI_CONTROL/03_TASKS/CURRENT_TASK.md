# Tâche en cours — TASK-041 / Lot 6 : journaux et données partagées

- Date : 10/12/2026.
- Statut : **PR #225 OUVERTE EN BROUILLON — CI PUSH #48506990788 RÉUSSI (1 081/1 081) — CI PR #48507416406 EN COURS**.
- Autorisation propriétaire : « Continuez le lot 6 » ; niveau A. Aucune fusion ni aucun déploiement.
- Branche : `feat/task-041-lot6-journaux-donnees-partagees-2026-12-10`.
- Fiche : `AI_CONTROL/03_TASKS/TASK-041_LOT6_JOURNAUX_DONNEES_PARTAGEES.md`.
- Rapport : `AI_CONTROL/08_REPORTS/TASK-041_LOT6_JOURNAUX_DONNEES_PARTAGEES.md`.
- Référence : TASK-035, lot 6 — journaux et données partagées.
- Travail : entrée canonique « Activité & audit » ; alias `#/audit` préservé ; mutualisation des vérifications concurrentes de disponibilité des sources ; cache UI du catalogue limité à 60 secondes ; couche commune Owner de coalescence des GET en cours isolée par compte et rôle effectif, avec invalidation après écriture/renouvellement de session ; en-têtes `private, no-store` sur les lectures privées ciblées.
- Fichiers : `public/js/owner/main.js`, `public/js/owner/v-activity.js`, `server/services/owner-center.js`, `server/routes/index.js`, `public/js/owner/ui.js`, `public/js/owner/read-coordinator.js`, `test/owner-center.test.js`, `test/owner-activity-navigation.test.js`, `test/owner-read-coordinator.test.js`.
- Tests ajoutés : concurrence du cache de disponibilité, reprise après erreur, invalidation du cache de sécurité, alias et en-têtes privés. `npm ci`, `npm run stamp-sw:check` et `npm test` réussis sur le run push #48506990788 : 1 081/1 081, 0 échec, 0 ignoré. Run PR #48507416406 du HEAD final en cours.
- Invariants : aucun cache de données personnelles ou d'événements métier ; journal de connexions distinct de l'audit ; permissions serveur conservées.
- Recette visuelle navigateur/Android/desktop : non exécutée.
- Exclusions : aucun SQL/migration/schéma/donnée/secret/dépendance/workflow/Render/Neon/fournisseur réel/production ; aucune fusion, aucun déploiement, aucun rollback.
- Lot 5 TASK-040 : PR #224 fusionnée par le propriétaire le 10/12/2026 à 08:29:49 UTC ; CI 1 072/1 072 réussie ; recette visuelle restante.
