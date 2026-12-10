# Tâche en cours — TASK-040 / Lot 5 : compte et sécurité

- Date : 10/12/2026.
- Statut : **CODE ET TESTS CIBLÉS POUSSÉS — PR #224 OUVERTE — CI #48443579887 : CONTRÔLE SW OK, TESTS EN COURS**.
- Autorisation propriétaire : « Continuez avec le lot 5 » ; niveau A. Aucune fusion ni aucun déploiement.
- Base : `main` au commit `fc8928c070635fd213c702db865fdaadfccadbf7` (Lot 4 / PR #223 fusionnée).
- Branche : `feat/task-040-lot5-compte-securite-2026-12-10`.
- Fiche : `AI_CONTROL/03_TASKS/TASK-040_LOT5_COMPTE_SECURITE.md`.
- Rapport : `AI_CONTROL/08_REPORTS/TASK-040_LOT5_COMPTE_SECURITE.md`.
- Périmètre : profil canonique unique ; consentement analytique non relu en mode intégré ; préférences de notifications et MFA personnelle conservées ; redirection de `#/profil-legacy` ; liens d'aide corrigés vers `/guides`.
- Fichiers applicatifs : `public/js/pages/account.js`, `public/js/pages/centre.js`, `public/js/pages/centre-standard.js`, `public/js/app.js`, `public/sw.js` ; test `test/task-040-account-security.test.js`.
- Tests ciblés : ajoutés ; `stamp-sw:check` réussi après correction ; une assertion statique trop stricte a été corrigée ; CI push #48443937050 et PR #48443945764 réussies : 1 072 tests, 0 échec, 0 ignoré. Revalidation du HEAD documentaire en cours.
- Recette visuelle navigateur/Android/desktop : non exécutée.
- Exclusions : aucun SQL/migration/schéma/donnée/secret/dépendance/workflow/Render/Neon/fournisseur réel/production ; aucune fusion, aucun déploiement, aucun rollback.
- Lots précédents : PR #222 fusionnée au commit `9e5ed8ef7e0f3bc9d405899fd569f57acdfc0d64` ; PR #223 fusionnée au commit `fc8928c070635fd213c702db865fdaadfccadbf7`.
