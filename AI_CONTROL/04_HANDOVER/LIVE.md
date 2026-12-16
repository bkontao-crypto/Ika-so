# Relais IKA SÔ — 16/12/2026 — TASK-025

- Dépôt : `bkontao-crypto/Ika-so`.
- Intégration : `Nouvelle/Conception_de_sponsoring`, HEAD `366136e95d97739c5df99e4982e0d73605a4c301).
- PR #323 fusionnée ; CI post-fusion run `49712902486` réussie sur les trois jobs : tests unitaires + intégration PostgreSQL, Docker et Service Worker.
- PR #266 reste ouverte vers `main`, hors périmètre.
- Lot actif : matrice HTTP de la lecture de la localisation GPS staff `GET /staff/listings/:id/geo`.
- Revue : `geo.getForStaff` appelle `accounts.requireStaff(userId)` (MODERATOR minimum), vérifie l'existence de l'annonce et renvoie la localisation ; route GET seule. Pas de test HTTP dédié identifié.
- Test ajouté dans `test/p0-security-http.test.js` : anonyme 401, USER 403, MODERATOR/ADMIN/SUPERADMIN 200 ; aucun appel service après refus ; POST sur le même chemin 404 sans appel service.
- Branche de travail : `test/task-025-staff-listing-geo-http-2026-12-16`, créée depuis le HEAD d'intégration confirmé après PR #323. Commit test `bed6926e8f2331ff4ac7b435b31d37af38a4da96`.
- Portée tests HTTP et suivi uniquement ; service stubé, aucune localisation réelle consultée ou modifiée.
- PR #324 ouverte en brouillon vers `Nouvelle/Conception_de_sponsoring` : https://github.com/bkontao-crypto/Ika-so/pull/324. Run push initial `49714828407` en cours (Service Worker réussi ; tests/PostgreSQL et Docker encore en cours). Mettre à jour le relais puis contrôler la CI sur le HEAD final avant de présenter le lot comme validé. Fusion réservée au propriétaire.
- Restauration PostgreSQL suspendue jusqu'à base jetable identifiée et autorisation explicite.

## Garde-fous

Un seul agent écrivain. Aucune fusion par l'agent, aucun déploiement, aucun paiement/SMS réel, aucun changement de `main`.
