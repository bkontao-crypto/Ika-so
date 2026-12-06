# Tâche en cours — TASK-032 / callback HTTP PayDunya

- Session : 06/12/2026.
- Statut : EN COURS — tests HTTP ciblés ajoutés ; validation locale/CI non encore obtenue.
- Autorisation : EXEC-001, limitée aux tests, corrections réversibles, documentation, branche et PR brouillon.
- Branche : `test/task-032-paydunya-payout-callback-http-2026-12-06`, créée depuis `main` au commit `c4415981fd50b4ff789a29b21246b0b3834baae8`.
- Commit actuel : `c42057f35538a4d2493a4221bc43c47eea94f6f2`.
- Fichier modifié : `test/payouts-pg.test.js`.
- Couverture ajoutée : signature invalide, token inconnu, vérification du statut côté serveur, statut pending sans écriture financière, erreur réseau sans validation abusive.
- Infrastructure : Express/HTTP réel, PostgreSQL isolé via `DATABASE_URL_TEST`, réseau PayDunya simulé.
- Fiche : `AI_CONTROL/03_TASKS/TASK-032_CALLBACK_RETRAIT_PAYDUNYA.md`.
- Rapport : `AI_CONTROL/08_REPORTS/2026-12-06_TASK-032_CALLBACK_PAYDUNYA.md`.
- PR : à créer en brouillon ; CI non encore déclenchée.
- Sécurité : retraits désactivés ; aucun appel fournisseur réel, aucune clé réelle, aucune opération financière, aucun déploiement, aucune modification Render/Neon/production, aucune fusion.
- Prochaine action : ouvrir la PR brouillon, lire les journaux CI du HEAD exact, corriger les échecs démontrés et exécuter la suite complète via CI.
