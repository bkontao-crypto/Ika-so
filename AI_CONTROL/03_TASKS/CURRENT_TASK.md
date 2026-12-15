# Tâche courante — TASK-025 : matrice de sécurité des routes staff

- Date : 15/12/2026.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, HEAD fusionné `588c05e042e11c11d0252de652c8430770807419`.
- Branche documentaire : `docs/task-025-post-merge-reconciliation-2026-12-15`.
- Autorisation : EXEC-001 ACTIVE ; TASK-025 autorisée pour corrections réversibles, tests et documentation. Fusion réservée au propriétaire.
- Statut : EN COURS — PR #278 fusionnée ; couverture HTTP étendue. Matrice route→délégation→permission→service→SQL/audit et preuve de restauration PostgreSQL jetable restent à terminer.
- Un seul agent écrivain sur cette tâche.

## État vérifié
- PR #276 : fusionnée ; CI #49439615804 réussie sur les trois jobs.
- PR #277 : fusionnée ; CI #49440986041 réussie sur les trois jobs.
- PR #278 : fusionnée par le propriétaire ; CI PR #49443172901 et #49443237875 réussies sur test, Docker et Service Worker.
- CI déclenchées sur le commit de fusion #588c05e : runs push #49444100119 et #49443959772 encore en cours au dernier contrôle.
- PR #266 vers `main` reste ouverte et hors périmètre.

## Prochaine action
Reprendre l'inventaire route par route, prioriser les écritures sensibles (pièces privées, rôles/sanctions, paiements, exports), compléter les tests HTTP positifs/négatifs et ne préparer la restauration que sur une base PostgreSQL jetable identifiée. Aucun accès Neon/Render/production.

## Exclusions
Aucune migration, restauration réelle hors base jetable explicitement autorisée, accès/changement Render/Neon/production, secret, paiement/SMS réel, déploiement, fusion par l'agent ou modification de `main`.
