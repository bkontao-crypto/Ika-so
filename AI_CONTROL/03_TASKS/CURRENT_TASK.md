# Tâche courante — TASK-025 : matrice de sécurité des routes staff

- Date : 16/12/2026.
- Branche d’intégration : `Nouvelle/Conception_de_sponsoring`, HEAD vérifié `a3f3ca7f90e93b3f6b6eec68ef673d9759d1b287` (identique au commit de fusion de la PR #311).
- Branche de travail actuelle : `docs/task-025-reconcile-pr311-merged-2026-12-16`.
- Autorisation : EXEC-001 ACTIVE ; TASK-025 niveau A pour tests réversibles et documentation sur branche dédiée. Fusion réservée au propriétaire.
- Statut : PR #312 ouverte vers `Nouvelle/Conception_de_sponsoring`, non fusionnée ; réconciliation documentaire uniquement.
- PR #311 : fermée et fusionnée ; commit de fusion `a3f3ca7f90e93b3f6b6eec68ef673d9759d1b287`.
- Preuve CI de #311 : run push #49581356075 réussi sur le commit `6dc74c58a0afc3a243f48340206e8dc4fb688304`, jobs `test`, `docker` et `service-worker` réussis. Le run est antérieur aux commits documentaires finaux de la branche de PR.
- Lot #311 intégré : `test/staff-account-status-pg.test.js`, preuve PostgreSQL isolée du rollback du bannissement après échec d’audit, du bannissement réussi et de la levée avec restauration de visibilité.
- PR #266 reste ouverte et cible `main` ; elle est hors périmètre. Aucune autre PR ouverte vers la branche d’intégration n’a été détectée.
- Vérification ciblée des pièces privées : protections et tests déjà présents (TASK-027/TASK-028, `test/p0-security-http.test.js`, `test/advertiser-applications.test.js`). Ne pas dupliquer cette couverture sans lacune précise.
- Après fusion de #312 par le propriétaire : reprendre la matrice TASK-025 route → délégation → permission → service → SQL → audit sur les opérations sensibles réellement non couvertes, en distinguant défaut confirmé et manque de preuve.
- Preuve de restauration PostgreSQL : en attente d’une base jetable identifiée et d’une autorisation explicite.

## Garde-fous

Aucune fusion par l’agent, aucun déploiement, aucune opération Neon/Render/production, aucun paiement/SMS réel, aucun changement de `main`. Distinguer tests simulés, tests PostgreSQL et validation opérationnelle.
