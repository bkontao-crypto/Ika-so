# Tâche courante — TASK-025 : matrice de sécurité des routes staff

- Date : 16/12/2026.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, HEAD confirmé après PR #323 : `366136e95d97739c5df99e4982e0d73605a4c301`.
- PR #323 fusionnée par le propriétaire ; CI post-fusion run `49712902486` réussie sur les trois jobs : tests unitaires + intégration PostgreSQL, Docker et Service Worker.
- PR #266 reste ouverte vers `main`, hors périmètre.
- Couverture intégrée : pièces privées, délégations, rôles/sanctions, commissions, retraits, reset-link, permissions individuelles, offres/tarifs, paiements/remboursements, facturation notifications/crédit manuel, Monetization Manager, liste noire, Centre des activations et modération Découvrir.
- Autorisation : EXEC-001 ACTIVE ; TASK-025 niveau A pour tests réversibles et documentation sur branche dédiée. Fusion réservée au propriétaire.
- Lot actif : matrice HTTP de lecture de la localisation GPS exacte par le personnel — `GET /staff/listings/:id/geo`.
- Constat : `server/services/geo.js#getForStaff` exige `accounts.requireStaff(userId)` (MODERATOR minimum) et vérifie l'existence de l'annonce ; la route est en lecture seule. Aucun test HTTP dédié n'a été trouvé dans `test/p0-security-http.test.js) ni dans les fichiers de test spécialisés.
- Test ajouté dans `test/p0-security-http.test.js` : anonyme 401 ; USER 403 ; MODERATOR, ADMIN et SUPERADMIN 200 ; aucune invocation service après refus ; POST sur le même chemin refusé (404), sans appel service.
- Portée : test HTTP avec service stubé et documentation uniquement ; aucune donnée de géolocalisation réelle lue ou modifiée, aucun code métier, SQL, permission, migration, Neon/Render/production ou déploiement.
- Branche active : `test/task-025-staff-listing-geo-http-2026-12-16`, issue du HEAD d'intégration ci-dessus.
- Commit de test : `bed6926e8f2331ff4ac7b435b31d37af38a4da96`. PR #324 ouverte en brouillon : https://github.com/bkontao-crypto/Ika-so/pull/324. Run push initial `49714828407` en cours ; la CI du HEAD final après mise à jour du relais reste à contrôler.
- Restauration PostgreSQL : suspendue jusqu'à identification d'une base jetable et autorisation explicite.

## Garde-fous

Un seul agent écrivain sur la tâche. Aucune fusion par l'agent, aucun déploiement, aucun paiement/SMS réel, aucun changement de `main). Distinguer tests simulés, tests PostgreSQL et validation opérationnelle.
