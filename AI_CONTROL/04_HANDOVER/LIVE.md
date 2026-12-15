# Relais IKA SÔ — 15/12/2026 — TASK-025, contrôles staff

- Dépôt : bkontao-crypto/Ika-so.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, HEAD `bdf583d55da92dfcefa643d0fcd8252f960323e6`.
- Branche active : `audit/task-025-reconcile-pr288-2026-12-15`, créée depuis le HEAD de la branche de test.
- PR #288 : https://github.com/bkontao-crypto/Ika-so/pull/288 — fusionnée par le propriétaire le 15/12/2026 à 04:04:09 UTC ; commit `bdf583d55da92dfcefa643d0fcd8252f960323e6`.
- CI #49459673464 : réussite complète sur les jobs `test`, `docker` et `service-worker`.
- PR #266 vers `main` reste ouverte et hors périmètre. La comparaison indique 249 commits en avance et 9 en retard ; ne pas synchroniser ni fusionner vers `main`.
- Autorisation : EXEC-001 ACTIVE ; tests réversibles et documentation TASK-025 ; fusion réservée au propriétaire.

## Derniers résultats
- PR #286 : tests HTTP du lien de réinitialisation staff, délégation `users`, hiérarchie des rangs et `Cache-Control: no-store` ; CI #49456773405 réussie.
- PR #287 : tests HTTP du journal de restauration ; CI #49458145428 réussie. Aucune restauration exécutée.
- PR #288 : tests HTTP des sanctions de comptes ; CI #49459673464 réussie. USER/ADMIN sans délégation refusés ; MODERATOR délégué limité à RESTRICTED ; ADMIN délégué peut bannir un USER ; auto-sanction et cible de rang égal refusées. Les écritures/audits du scénario BANNED sont contrôlés par mocks transactionnels.

## Suite exacte
1. Reprendre la matrice route→délégation→permission→service→SQL→audit et prioriser les routes staff sensibles non couvertes.
2. Réutiliser les tests HTTP existants ; ne pas répéter les cas déjà fusionnés.
3. Distinguer les lacunes de couverture des défauts applicatifs démontrés.
4. La preuve de restauration PostgreSQL reste conditionnée à l'identification d'une base jetable et à une autorisation explicite.

## Garde-fous
Aucune migration, opération Neon/Render/production, lecture de secret, paiement/SMS réel, déploiement, fusion par l'agent, modification de `main` ni restauration réelle.
