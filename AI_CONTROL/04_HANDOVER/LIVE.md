# Relais IKA SÔ — 16/12/2026 — TASK-025

- Dépôt : `bkontao-crypto/Ika-so`.
- Branche d’intégration : `Nouvelle/Conception_de_sponsoring`, HEAD `4e0ed349d99f6c7ef2cd032bad98abcd75a17106`, commit de fusion de la PR #313.
- PR #311, #312 et #313 : fusionnées par le propriétaire ; #313 ajoute les tests HTTP des permissions individuelles.
- CI post-fusion #313, run `49692158782` : Docker et Service Worker réussis ; job `test` encore en cours au dernier contrôle.
- Branche de travail actuelle : `test/task-025-permission-grants-audit-rollback-pg-2026-12-16`.
- Test ajouté : `test/permission-grants-audit-rollback-pg.test.js`, commit initial `ade6a9679cf88c665521ce709253c1d4431c9369`.
- But : forcer l'échec d'audit dans PostgreSQL et prouver le rollback de l'octroi et du retrait d'une permission ; confirmer ensuite que les deux opérations réussissent quand le trigger est retiré.
- Garde : base créée depuis `DATABASE_URL_TEST` uniquement, nom de base contenant `test`. Aucun test local revendiqué.
- Fichiers de suivi actualisés sur cette branche : `CURRENT_TASK.md` et `LIVE.md`.
- Portée strictement tests et suivi : aucun code métier, permission, migration, donnée persistante, configuration, fournisseur, paiement réel, déploiement ou opération Neon/Render/production modifié.
- PR #266 reste ouverte vers `main`, hors périmètre.
- Matrice TASK-025 encore incomplète : continuer sur les routes sensibles sans répéter les tests existants. Restauration PostgreSQL en attente d'une base jetable identifiée et d'une autorisation explicite.

## Garde-fous

Un seul agent écrivain par tâche. Aucune fusion par l'agent, aucun déploiement, aucune opération Neon/Render/production, aucun paiement/SMS réel. Aucun travail sur `main`.
