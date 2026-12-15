# Relais IKA SÔ — 15/12/2026 — TASK-025, contrôles staff

- Dépôt : bkontao-crypto/Ika-so.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, HEAD `bdf583d55da92dfcefa643d0fcd8252f960323e6`.
- Branche active : `audit/task-025-reconcile-pr288-2026-12-15`.
- PR #288 : https://github.com/bkontao-crypto/Ika-so/pull/288 — fusionnée par le propriétaire le 15/12/2026 à 04:04:09 UTC ; commit `bdf583d55da92dfcefa643d0fcd8252f960323e6`.
- CI #49459673464 : réussite complète sur les jobs `test`, `docker` et `service-worker`.
- PR #289 : https://github.com/bkontao-crypto/Ika-so/pull/289 — brouillon ouvert vers la branche de test ; commit de test `a471d2f538fe33c680770b546227dcd1f51ab08c` ; CI à attendre.
- PR #266 vers `main` reste ouverte et hors périmètre. La comparaison indique 249 commits en avance et 9 en retard ; ne pas synchroniser ni fusionner vers `main`.
- Autorisation : EXEC-001 ACTIVE ; tests réversibles et documentation TASK-025 ; fusion réservée au propriétaire.

## Derniers résultats
- PR #286 : tests HTTP du lien de réinitialisation staff, délégation `users`, hiérarchie des rangs et `Cache-Control: no-store` ; CI #49456773405 réussie.
- PR #287 : tests HTTP du journal de restauration ; CI #49458145428 réussie. Aucune restauration exécutée.
- PR #288 : tests HTTP des sanctions de comptes ; CI #49459673464 réussie. USER/ADMIN sans délégation refusés ; MODERATOR délégué limité à RESTRICTED ; ADMIN délégué peut bannir un USER ; auto-sanction et cible de rang égal refusées.
- PR #289 : tests HTTP des routes de délégation Owner ; vérifie refus USER/MODERATOR/ADMIN sans requête SQL, accès SUPERADMIN pour lecture/attribution/retrait et rejet d'un module non délégable. CI en attente.

## Suite exacte
1. Contrôler le CI de la PR #289 et corriger si nécessaire.
2. Reprendre la matrice route→délégation→permission→service→SQL→audit sur les routes staff sensibles restantes.
3. Réutiliser les tests existants et distinguer les lacunes de couverture des défauts applicatifs démontrés.
4. La preuve de restauration PostgreSQL reste conditionnée à l'identification d'une base jetable et à une autorisation explicite.

## Garde-fous
Aucune migration, opération Neon/Render/production, lecture de secret, paiement/SMS réel, déploiement, fusion par l'agent, modification de `main` ni restauration réelle.
