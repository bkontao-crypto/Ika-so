# Relais IKA SÔ — 20/12/2026 — TASK-025 / preuve de restauration PostgreSQL

## État actuel
- Tâche active : TASK-025 — clôture technique de l'audit des contrôles staff.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`.
- Branche de travail : `test/task-025-postgres-restore-roundtrip-2026-12-20`.
- PR #339 et #340 fusionnées dans la branche de test ; CI de chacune réussie sur tests PostgreSQL, Docker et Service Worker.
- PR #341 ouverte en brouillon : ajoute un test d'intégration de restauration sur le PostgreSQL local jetable de CI. La base source est créée par le test, un dump custom réel est produit avec `pg_dump`, puis restauré avec `pg_restore`; les volumes métier et le nettoyage sont vérifiés. Seule la commande `age --decrypt` est simulée.
- Prochaine action : vérifier les jobs CI de PR #341 sur son HEAD final ; corriger tout échec avant de déclarer la preuve réussie.
- Après validation de cette preuve, reprendre la matrice route → délégation Owner → permission métier → garde service → SQL → audit et clôturer les écarts techniques restants de TASK-025.
- Les recettes visuelles/navigateur sont reportées à la phase finale, conformément à la priorité du propriétaire.
- PR #266 vers `main` reste ouverte, non fusionnée et non modifiée.

## Garde-fous
- Aucun changement sur `main`, aucune fusion vers `main`, aucun déploiement.
- Aucune opération Render/Neon/production, aucun secret lu, aucun paiement/SMS réel.
- Le test de restauration est strictement limité au PostgreSQL local jetable de CI ; aucune restauration sur données réelles ou production.
- Fusion des PR réservée au propriétaire (niveau A).
