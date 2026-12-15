# Relais IKA SÔ — 15/12/2026 — TASK-025, matrice des retraits

- Dépôt : bkontao-crypto/Ika-so.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, HEAD `d09539c6bca0ffe4058cb80a6bdb09a46befcfad`.
- PR #302 fusionnée par le propriétaire ; CI #49478878203 réussie sur tests PostgreSQL, Docker et Service Worker.
- Branche active : `audit/task-025-payouts-access-matrix-2026-12-15`, HEAD de travail après ajout des tests d'accès au module retraits.
- Autorisation : EXEC-001 ACTIVE, TASK-025, niveau A ; tests et documentation uniquement ; fusion réservée au propriétaire.

## Étape en cours
Le test PostgreSQL existant couvre déjà le cycle de retrait (vérification du moyen, première et seconde validation, exécution simulée, journal et contre-écriture). Le lot actuel étend la matrice HTTP aux 15 routes staff de retrait pour USER, MODERATOR et ADMIN.

- Les 15 routes doivent renvoyer 403 pour ces trois rôles.
- Le test vérifie que la demande reste REQUESTED, qu'aucun événement de retrait n'est ajouté et qu'aucune écriture PAYOUT n'est créée par ces appels refusés.
- Le parcours positif SUPERADMIN existant est conservé.
- Aucun fournisseur réel, paiement, migration, code applicatif, permission ou donnée de production modifié.

## Suite
1. Contrôler la CI sur le HEAD exact de la branche et corriger tout échec.
2. Ouvrir une PR vers la branche d'intégration ; fusion réservée au propriétaire.
3. Continuer la matrice des routes staff sensibles restantes.
4. Garder la preuve de restauration PostgreSQL pour une base jetable identifiée et une autorisation explicite.

## Garde-fous
Aucune modification de `main`, aucun déploiement, aucun accès/changement Neon/Render/production, aucun secret, aucun paiement réel ni restauration réelle.
