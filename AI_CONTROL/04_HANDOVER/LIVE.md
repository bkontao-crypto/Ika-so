# Relais IKA SÔ — 16/12/2026 — TASK-025

- Dépôt : `bkontao-crypto/Ika-so`.
- Intégration : `Nouvelle/Conception_de_sponsoring`, HEAD `60d5db7614611f13059b495f8b46fe514611f096`.
- PR #322 fusionnée ; CI post-fusion run `49711219469` entièrement réussie : tests unitaires + intégration PostgreSQL, Docker et Service Worker.
- PR #266 reste ouverte vers `main`, hors périmètre.
- Lot actif : couverture HTTP de la modération « Découvrir » sur les quatre routes de signalements / hide / dismiss / restore.
- Constat : tests service existants dans `test/decouvrir.test.js` pour masquage, rétablissement et audit ; absence de matrice HTTP dédiée pour les quatre endpoints.
- Test ajouté dans `test/p0-security-http.test.js` sur branche dédiée : anonyme 401 ; USER, ADMIN sans module et ADMIN délégué au mauvais module 403 ; MODERATOR, ADMIN délégué `moderation` et SUPERADMIN 200 ; aucun service atteint après refus.
- Branche active : `test/task-025-discover-moderation-http-2026-12-16`, issue du HEAD d'intégration ci-dessus. Commit test : `4a23c7f38d21a0648fd31d754e858658d78f0713`.
- Portée tests et suivi uniquement ; services stubés, aucun masquage/rétablissement réel, aucune donnée ou règle métier modifiée.
- PR #323 ouverte en brouillon vers `Nouvelle/Conception_de_sponsoring` : https://github.com/bkontao-crypto/Ika-so/pull/323 ; HEAD `e097fd5fc0739fb66ab1281b8b457ae33fe1d283`.
- CI du HEAD PR : run push `49711888092` en cours ; run pull_request `49711939400` en attente. Contrôler les trois jobs sur le HEAD final avant de présenter le lot comme validé. Fusion réservée au propriétaire.
- Restauration PostgreSQL toujours suspendue jusqu'à identification d'une base jetable et autorisation explicite.

## Garde-fous

Un seul agent écrivain. Aucune fusion par l'agent, aucun déploiement, aucun paiement/SMS réel, aucun changement de `main`.
