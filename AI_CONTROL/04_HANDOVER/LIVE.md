# Relais IKA SÔ — 16/12/2026 — TASK-025

- Dépôt : `bkontao-crypto/Ika-so`.
- Branche d’intégration : `Nouvelle/Conception_de_sponsoring`, HEAD `f5bea003d03571643c4dc797fd0cddcce4d41dd9` après fusion de PR #312.
- PR #311 et #312 : fusionnées par le propriétaire ; PR #312 au commit `f5bea003d03571643c4dc797fd0cddcce4d41dd9`.
- Nouveau lot test : branche `test/task-025-permission-grants-http-2026-12-16`, commit test `3175310a0d5737ea2b720ae34ea45c9dc9951ad8`, fichier `test/permission-grants-http.test.js`.
- Couverture visée : refus USER/MODERATOR/ADMIN sur lecture/octroi/retrait avant SQL ; accès SUPERADMIN ; mutations et audits dans les transactions ; refus d’une permission non délégable.
- Portée : tests et suivi uniquement. Aucun code métier, permission, migration, donnée, configuration ou paiement réel modifié.
- CI : aucun run push trouvé au premier contrôle ; PR à ouvrir vers la branche de test pour déclencher les contrôles. Résultat non encore validé.
- PR #266 reste ouverte vers `main`, hors périmètre.
- Couverture à réutiliser : `test/owner-delegations-http.test.js` pour les délégations Owner ; tests existants de rôles, sanctions, pièces privées et exports.
- Prochaine étape : ouvrir la PR du lot, vérifier la CI sur son HEAD final, puis poursuivre la matrice TASK-025 sans répéter les scénarios déjà couverts.
- Restauration PostgreSQL : reste en attente d’une base jetable identifiée et d’une autorisation explicite.

## Garde-fous

Un seul agent écrivain par tâche. Aucune fusion par l’agent, aucun déploiement, aucune opération Neon/Render/production, aucun paiement/SMS réel. Aucun travail sur `main`.
