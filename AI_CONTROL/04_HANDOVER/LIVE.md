# Relais IKA SÔ — 15/12/2026 — TASK-025, Premium et exports sensibles

- Dépôt : bkontao-crypto/Ika-so.
- Branche de test : `Nouvelle/Conception_de_sponsoring`, base du lot `269f6463c755a76b3c4a52f7b8ea047ec83f7ca6`.
- Branche active : `audit/task-025-premium-export-http-matrix-2026-12-15`.
- Autorisation : EXEC-001 ACTIVE ; tests, corrections réversibles et documentation TASK-025. Fusion réservée au propriétaire.
- PR #266 vers `main` reste ouverte et intacte.

## État précédent
- PR #280 fusionnée par le propriétaire ; CI #49444819345 réussie sur les trois jobs : tests PostgreSQL, Docker et Service Worker.
- PR #280 couvrait la décision des dossiers annonceur et le workflow Badge Étoile. Elle comblait des lacunes de tests ; aucun contournement d'accès réel n'était démontré.

## Lot en cours
- Tests ajoutés dans `test/p0-security-http.test.js` :
  - file et étapes de demandes Premium : ADMIN délégué `payments` et SUPERADMIN autorisés ; USER, MODERATOR et ADMIN sans délégation refusés ;
  - étapes de remboursement Premium et décision finale : SUPERADMIN uniquement ;
  - export CSV du répertoire utilisateurs : module `users`, rôle ADMIN minimum, réponses `no-store` ;
  - exports CSV/PDF du journal d'activité : module `activity`, permission `audit.read`, réponses `no-store`.
- Les mocks reproduisent les niveaux de rôle/permission du service ; ces tests vérifient le passage HTTP vers le service, pas une recette complète SQL.
- Commit tests : `b1c37fae42bb7bfe92abb3b53cc2de256a0319ba`.
- CI du nouveau lot : à déclencher/contrôler. Aucun code de production, migration, permission ou règle métier modifiés.

## Suite exacte
Ouvrir/contrôler la PR brouillon et suivre la CI ; corriger tout échec. Ensuite poursuivre la matrice des routes restantes. La preuve de restauration PostgreSQL ne sera préparée que sur une base jetable identifiée et autorisée. Aucun accès Neon/Render/production.

## Garde-fous
Aucune fusion par l'agent, aucun déploiement, aucune migration réelle, aucun accès/changement Neon/Render/production, aucun secret, aucun paiement/SMS réel, aucun changement de `main`.
