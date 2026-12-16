# Relais IKA SÔ — 16/12/2026 — TASK-025

- Dépôt : `bkontao-crypto/Ika-so`.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, HEAD confirmé : `2c53873663da034cbbca8f92deeed10020ce7a2a`.
- PR #321 fusionnée par le propriétaire ; run post-fusion `49707223131` entièrement réussi : tests/PostgreSQL, Docker et Service Worker.
- PR #266 reste ouverte vers `main`, hors périmètre.
- Nouvelle lacune ciblée : la matrice HTTP homogène du Centre des activations ne vérifiait pas les cinq routes pour USER, MODERATOR, ADMIN et SUPERADMIN ; les services imposent déjà SUPERADMIN.
- Branche de travail active : `test/task-025-activations-http-matrix-2026-12-16`.
- Test ajouté dans `test/p0-security-http.test.js` : overview, set, verify, guide, activate ; anonyme 401, USER/MODERATOR/ADMIN 403, SUPERADMIN 200 ; aucun effet privilégié exécuté après refus.
- Les tests PostgreSQL existants `centre-activations.test.js` et `centre-activations-guide.test.js` continuent de couvrir les parcours réels ; le nouveau test utilise des stubs et n'actionne aucun interrupteur.
- Fiche d'audit, CURRENT_TASK et APPROVALS réconciliés. CI du HEAD avant mise à jour du suivi : run `49708021008`, trois jobs réussis (tests unitaires + PostgreSQL, Docker, Service Worker). PR #322 ouverte vers `Nouvelle/Conception_de_sponsoring` ; fusion réservée au propriétaire. La mise à jour de suivi relance la CI sur le HEAD actualisé.
- Aucun code métier, permission, réglage, migration, donnée persistante, activation réelle, Neon/Render/production ou déploiement modifié.
- Restauration PostgreSQL interdite tant qu'une base jetable n'est pas identifiée et qu'une autorisation explicite n'est pas donnée.

## Garde-fous

Un seul agent écrivain. Aucune fusion par l'agent, aucun déploiement, aucun paiement/SMS réel, aucun changement de `main`.
