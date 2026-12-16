# Tâche courante — TASK-025 : matrice de sécurité des routes staff

- Date : 16/12/2026.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, HEAD confirmé après fusion PR #321 : `2c53873663da034cbbca8f92deeed10020ce7a2a`.
- PR #321 fusionnée par le propriétaire ; CI post-fusion run `49707223131` réussie sur les trois jobs : tests unitaires + intégration PostgreSQL, Docker et Service Worker. PR #266 reste ouverte vers `main`, hors périmètre.
- Couverture intégrée : pièces privées, délégations, rôles/sanctions, commissions, retraits, reset-link, permissions individuelles, offres/tarifs, paiements/remboursements, facturation notifications/crédit manuel, Monetization Manager, liste noire (lecture et mutations).
- Autorisation : EXEC-001 ACTIVE ; TASK-025 niveau A pour tests réversibles et documentation sur branche dédiée. Fusion réservée au propriétaire.
- Lot actif : matrice HTTP des cinq routes du Centre des activations. Les services exigent SUPERADMIN ; les tests PostgreSQL existants couvrent déjà les parcours réels, mais la matrice HTTP uniforme manquait pour MODERATOR et les cinq opérations.
- Branche active : `test/task-025-activations-http-matrix-2026-12-16`, issue du HEAD d'intégration confirmé après PR #321.
- Modifications : ajout d'un test dans `test/p0-security-http.test.js` pour anonyme (401), USER/MODERATOR/ADMIN (403), SUPERADMIN (200) sur overview, set, verify, guide et activate ; stubs empêchant toute opération privilégiée dans ce test.
- Fiche d'audit et autorisation mises à jour. Aucun code métier, permission, configuration, migration, réglage, activation réelle, donnée persistante, Neon/Render/production ou déploiement modifié.
- CI du HEAD avant mise à jour du suivi : run `49708021008` réussi sur les trois jobs (tests unitaires + intégration PostgreSQL, Docker, Service Worker). PR #322 ouverte vers `Nouvelle/Conception_de_sponsoring` ; fusion réservée au propriétaire. La mise à jour de suivi relance la CI sur le HEAD actualisé.
- Restauration PostgreSQL : toujours suspendue jusqu'à identification d'une base jetable et autorisation explicite.

## Garde-fous

Un seul agent écrivain sur la tâche. Aucune fusion par l'agent, aucun déploiement, aucune opération Neon/Render/production, aucun paiement/SMS réel. Aucun travail sur `main`. Distinguer tests simulés, tests PostgreSQL et validation opérationnelle.
