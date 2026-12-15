# Relais IKA SÔ — 15/12/2026 — TASK-025, contrôles staff

- Dépôt : bkontao-crypto/Ika-so.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, intégrant les PR #290 à #301 fusionnées par le propriétaire.
- Branche active : `audit/task-025-referral-decisions-http-2026-12-15` pour les tests HTTP des décisions d'apporteurs.
- PR #288 : https://github.com/bkontao-crypto/Ika-so/pull/288 — fusionnée par le propriétaire ; CI #49459673464 réussie sur test, docker et service-worker.
- PR #289 : https://github.com/bkontao-crypto/Ika-so/pull/289 — fusionnée par le propriétaire le 15/12/2026 à 04:11:50 UTC ; commit `6d3fc994762712ce83cba7e87438c42610b6a2cc`. Les deux runs CI #49460521591 et #49460523852 sont réussis sur test, docker et service-worker.
- PR #290 : https://github.com/bkontao-crypto/Ika-so/pull/290 — fusionnée par le propriétaire le 15/12/2026 à 04:22:50 UTC ; commit `da39b89d1f488337e48f737b1a7418061ac601c0`. CI #49461683206 et #49461686914 réussies (test, docker, service-worker).
- PR #266 vers `main` reste ouverte et hors périmètre. Ne pas synchroniser ni fusionner vers `main`.
- Autorisation : EXEC-001 ACTIVE ; tests, corrections réversibles et documentation TASK-025 ; fusion réservée au propriétaire.

## Derniers résultats
- PR #286 : tests HTTP du lien de réinitialisation staff, délégation `users`, hiérarchie des rangs et `Cache-Control: no-store` ; CI réussie.
- PR #287 : tests HTTP du journal de restauration ; CI réussie. Aucune restauration exécutée.
- PR #288 : tests HTTP des sanctions de comptes ; CI réussie.
- PR #289 : tests HTTP des routes de délégation Owner ; CI réussie. USER/MODERATOR/ADMIN refusés sans requête SQL ; SUPERADMIN autorisé ; module non délégable rejeté.
- Audit TASK-025 : PR #290 a corrigé la traçabilité des délégations ; PR #291 a rendu atomiques les journaux de sauvegarde/restauration et leurs audits. PR #292 a corrigé le contrôle manuel des incidents (insertion/audit atomiques, compteur exact). PR #293 a corrigé la résolution d'incident (transition/audit atomiques, audit uniquement sur transition effective). PR #294 a corrigé la création manuelle d'incident. PR #295 a corrigé l'atomicité des quatre actions du workflow des réclamations. PR #296 a corrigé l'atomicité de `homeForms.handle` et `homeForms.remove`. PR #297 a corrigé les audits séparés des mutations partenaires. PR #298 a corrigé `advertiserApplications.decide` : statut, rôle éventuel, message STAFF et audit sont atomiques. PR #300 a corrigé l'atomicité de `featuredRequests.decide` et `moderation.setFeatured`. PR #301 a corrigé le service Premium : les sept journaux transmettent le client transactionnel et les erreurs d'audit ne sont plus ignorées. Nouveau point : les décisions de commissions et de contestations d'apporteurs n'avaient pas de matrice HTTP dédiée.

- PR #291 : https://github.com/bkontao-crypto/Ika-so/pull/291 — fusionnée par le propriétaire ; CI run #49463119455 réussie sur test, Docker et Service Worker.
- PR #292 : https://github.com/bkontao-crypto/Ika-so/pull/292 — fusionnée par le propriétaire le 15/12/2026 ; commit `506ad6aba69bd4db5ab4ba912139a64754c20b3c`. CI #49464046342 réussie (test, Docker, Service Worker).
- PR #293 : https://github.com/bkontao-crypto/Ika-so/pull/293 — fusionnée par le propriétaire le 15/12/2026 à 04:46:48 UTC ; commit `44af3afcfde2dab08d743c130916166e463ff94a`. CI #49465489123 réussie (tests, Docker, Service Worker).
- PR #296 : https://github.com/bkontao-crypto/Ika-so/pull/296 — fusionnée par le propriétaire le 15/12/2026 à 05:08:23 UTC ; commit `9c2f43d6d386e6411d1003da6b611c6515a82a60`. CI #49468173322 réussie sur tests, Docker et Service Worker.
- PR #297 : https://github.com/bkontao-crypto/Ika-so/pull/297 — fusionnée par le propriétaire le 15/12/2026 à 05:16:39 UTC ; commit `70384b162af4cd1522b446fd62da7618d40dd12a`. CI #49469261268 réussie sur tests, Docker et Service Worker.
- PR #298 : https://github.com/bkontao-crypto/Ika-so/pull/298 — fusionnée par le propriétaire le 15/12/2026 à 05:38:57 UTC ; commit `7afd67a06d9f4b0c027c22c37ca4d195f737034e`. CI #49470035903 réussie sur tests, Docker et Service Worker.
- PR #299 : https://github.com/bkontao-crypto/Ika-so/pull/299 — fusionnée par le propriétaire le 15/12/2026 à 05:50:28 UTC ; commit de branche `089e88e41b9a257181dcc8bfa53e92bd2e38d5d8`. CI #49472094225 réussie sur tests, Docker et Service Worker.
- PR #300 : https://github.com/bkontao-crypto/Ika-so/pull/300 — fusionnée par le propriétaire le 15/12/2026 à 06:01:37 UTC ; CI #49474984015 réussie sur tests, Docker et Service Worker.
- PR #301 : https://github.com/bkontao-crypto/Ika-so/pull/301 — fusionnée par le propriétaire le 15/12/2026 à 06:21:23 UTC ; commit `9f032164e0a5b51842f8e3e79ed657ee8de104b4` ; CI #49476057022 réussie sur tests, Docker et Service Worker.

## Suite exacte
1. PR #294 : création d'incident et audit transactionnels ; fusionnée par le propriétaire le 15/12/2026 à 04:54:14 UTC.
2. PR #295 : les quatre opérations du workflow des réclamations regroupent modification et audit dans une transaction ; CI réussie, fusionnée par le propriétaire le 15/12/2026 à 05:02:30 UTC.
3. PR #297 : les quatre opérations partenaires regroupent mutation et audit dans une transaction ; CI réussie et fusionnée par le propriétaire.
4. PR #298 : décision des demandes annonceur, message STAFF éventuel et audit dans une transaction ; CI réussie et fusionnée par le propriétaire.
5. PR #299 : correction du lien d'accusé de réception dans la boîte de campagne ; CI réussie et fusionnée par le propriétaire.
6. PR #300 : rendre atomiques la décision de mise à la une, la mutation de l'annonce et les audits ; CI réussie, fusionnée par le propriétaire.
7. PR #301 : correction des sept journaux Premium, fusionnée et CI réussie.
8. Nouveau lot : tests HTTP des décisions de commissions d'apporteurs et des contestations, permission `economie.commissions` non délégable ; CI à contrôler.
9. Reprendre la matrice route→délégation→permission→service→SQL→audit sur les routes staff sensibles restantes.
10. La preuve de restauration PostgreSQL reste conditionnée à l'identification d'une base jetable et à une autorisation explicite.

## Garde-fous
Aucune migration, opération Neon/Render/production, lecture de secret, paiement/SMS réel, déploiement, fusion par l'agent, modification de `main` ni restauration réelle.
