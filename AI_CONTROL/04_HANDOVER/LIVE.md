# Relais IKA SÔ — 15/12/2026 — TASK-025, contrôles staff

- Dépôt : bkontao-crypto/Ika-so.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, dernier HEAD de référence connu `6d3fc994762712ce83cba7e87438c42610b6a2cc`.
- Branche active : `audit/task-025-delegation-audit-trail-2026-12-15`.
- PR #288 : https://github.com/bkontao-crypto/Ika-so/pull/288 — fusionnée par le propriétaire ; CI #49459673464 réussie sur test, docker et service-worker.
- PR #289 : https://github.com/bkontao-crypto/Ika-so/pull/289 — fusionnée par le propriétaire le 15/12/2026 à 04:11:50 UTC ; commit `6d3fc994762712ce83cba7e87438c42610b6a2cc`. Les deux runs CI #49460521591 et #49460523852 sont réussis sur test, docker et service-worker.
- PR #290 : https://github.com/bkontao-crypto/Ika-so/pull/290 — ouverte en brouillon ; correction proposée pour journaliser les attributions/retraits de délégation dans `ika_audit`, avec tests HTTP et PostgreSQL. CI à contrôler.
- PR #266 vers `main` reste ouverte et hors périmètre. Ne pas synchroniser ni fusionner vers `main`.
- Autorisation : EXEC-001 ACTIVE ; tests, corrections réversibles et documentation TASK-025 ; fusion réservée au propriétaire.

## Derniers résultats
- PR #286 : tests HTTP du lien de réinitialisation staff, délégation `users`, hiérarchie des rangs et `Cache-Control: no-store` ; CI réussie.
- PR #287 : tests HTTP du journal de restauration ; CI réussie. Aucune restauration exécutée.
- PR #288 : tests HTTP des sanctions de comptes ; CI réussie.
- PR #289 : tests HTTP des routes de délégation Owner ; CI réussie. USER/MODERATOR/ADMIN refusés sans requête SQL ; SUPERADMIN autorisé ; module non délégable rejeté.
- Audit TASK-025 : comparaison du service des délégations avec `permission-grants.js` a révélé l'absence de trace durable des changements Owner. PR #290 propose des événements `OWNER_DELEGATION_GRANT` et `OWNER_DELEGATION_REVOKE` atomiques avec l'écriture.

## Suite exacte
1. Contrôler les jobs CI de la PR #290.
2. Après CI, faire relire/valider la PR par le propriétaire ; ne pas fusionner soi-même.
3. Reprendre la matrice route→délégation→permission→service→SQL→audit sur les routes staff sensibles restantes.
4. La preuve de restauration PostgreSQL reste conditionnée à l'identification d'une base jetable et à une autorisation explicite.

## Garde-fous
Aucune migration, opération Neon/Render/production, lecture de secret, paiement/SMS réel, déploiement, fusion par l'agent, modification de `main` ni restauration réelle.
