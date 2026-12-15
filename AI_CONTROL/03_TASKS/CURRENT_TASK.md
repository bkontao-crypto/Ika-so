# Tâche courante — TASK-025 : matrice de sécurité des routes staff

- Date : 15/12/2026.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, HEAD de départ `7f563875aec3c5425cf399721daeff4e348e1912`.
- Branche active : `audit/task-025-star-badge-http-matrix-2026-12-15`.
- Autorisation : EXEC-001 ACTIVE ; TASK-025 autorisée pour corrections réversibles, tests et documentation. Fusion réservée au propriétaire.
- Statut : EN COURS — tests HTTP ajoutés pour décisions annonceur et workflow Badge Étoile ; CI à exécuter. Matrice exhaustive et restauration PostgreSQL jetable restent ouvertes.
- Un seul agent écrivain sur cette tâche.

## État de référence
- PR #278 et PR #279 fusionnées dans la branche de test.
- CI PR #278 #49443172901 et #49443237875 réussies.
- CI post-fusion PR #278 : runs #49444100119 et #49443959772 réussis.
- CI PR #279 : run #49444178034 réussi (test, Docker, Service Worker).
- PR #266 vers `main` reste ouverte et hors périmètre.

## Lot actif
Ajouter des tests HTTP de permissions pour les décisions des dossiers annonceur et les opérations Badge Étoile : revue documentaire/étapes par ADMIN délégué trust et habilité, décisions finales/retraits/purge réservés au SUPERADMIN. Aucun changement de production.

## Exclusions
Aucune migration, restauration réelle hors base jetable explicitement autorisée, accès/changement Render/Neon/production, secret, paiement/SMS réel, déploiement, fusion par l'agent ou modification de `main`.
