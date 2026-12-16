# Tâche courante — TASK-025 : matrice de sécurité des routes staff

- Date : 16/12/2026.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, HEAD confirmé : `60d5db7614611f13059b495f8b46fe514611f096`.
- PR #322 fusionnée par le propriétaire ; CI post-fusion run `49711219469` réussie sur les trois jobs : tests unitaires + intégration PostgreSQL, Docker et Service Worker. PR #266 reste ouverte vers `main`, hors périmètre.
- Couverture intégrée : pièces privées, délégations, rôles/sanctions, commissions, retraits, reset-link, permissions individuelles, offres/tarifs, paiements/remboursements, facturation notifications/crédit manuel, Monetization Manager, liste noire et Centre des activations.
- Autorisation : EXEC-001 ACTIVE ; TASK-025 niveau A pour tests réversibles et documentation sur branche dédiée. Fusion réservée au propriétaire.
- Lot actif : matrice HTTP de la modération « Découvrir » — lecture des signalements, masquage, classement des signalements et rétablissement d'une publication.
- Lacune constatée : le test service `test/decouvrir.test.js` couvre déjà hide/restore et leurs audits, mais la matrice HTTP ne vérifiait pas les quatre routes ni la barrière Owner `moderation`.
- Contrôle existant : `requireOwnerModule` / `requireOwnerGate` exigent le module `moderation` ; le service exige MODERATOR minimum. MODERATOR est limité à ce module, ADMIN doit avoir une délégation explicite, SUPERADMIN est autorisé.
- Branche active : `test/task-025-discover-moderation-http-2026-12-16`, créée depuis le HEAD d'intégration confirmé ci-dessus.
- Test ajouté dans `test/p0-security-http.test.js` : anonyme 401 ; USER, ADMIN sans délégation et ADMIN délégué au mauvais module 403 ; MODERATOR, ADMIN délégué `moderation` et SUPERADMIN 200 sur les quatre routes ; aucun service atteint après refus.
- Portée : tests HTTP et documentation uniquement, services stubés ; aucun changement métier, SQL, audit réel, publication réelle, permission, migration, donnée, Neon/Render/production ou déploiement.
- PR #323 ouverte en brouillon vers `Nouvelle/Conception_de_sponsoring` ; HEAD `e097fd5fc0739fb66ab1281b8b457ae33fe1d283`. Runs push `49711888092` (en cours) et pull_request `49711939400` (en attente) à contrôler sur le HEAD final.
- Restauration PostgreSQL : suspendue jusqu'à identification d'une base jetable et autorisation explicite.

## Garde-fous

Un seul agent écrivain sur la tâche. Aucune fusion par l'agent, aucun déploiement, aucune opération Neon/Render/production, aucun paiement/SMS réel. Aucun travail sur `main`. Distinguer tests simulés, tests PostgreSQL et validation opérationnelle.
