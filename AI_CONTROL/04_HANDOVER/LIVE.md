# Relais IKA SÔ — 15/12/2026 — TASK-025, tests HTTP P0

- Dépôt : bkontao-crypto/Ika-so.
- Base de test : commit 41545d8386816bf9bc3cfc43c0d0d854423207b4, après PR #277.
- Branche active : audit/task-025-sensitive-routes-followup-2026-12-15.
- Autorisation : EXEC-001 ACTIVE et TASK-025 ; corrections réversibles/tests/docs seulement. Pas de fusion par l'agent.
- PR #266 vers main laissée intacte.

## Lot réalisé
- Ajout de tests HTTP P0 pour les deux routes d'action de modération des avis.
- Ajout de tests HTTP P0 pour la prise en charge, la décision et le recours des campagnes sponsorisées, et la décision des demandes de mise à la une.
- Matrice rôle/module : USER, MODERATOR, ADMIN sans module, ADMIN avec mauvais module, ADMIN délégué à moderation, SUPERADMIN.
- Aucun code de production ni règle métier modifiés.
- Commit code/tests : efff77eebb659279fa9d482935b72733bb7c7609.
- CI #49443172901 déclenchée : Service Worker réussi ; Docker et tests encore en cours au dernier contrôle.

## Suite
Contrôler la CI, corriger tout échec, puis ouvrir une PR brouillon vers Nouvelle/Conception_de_sponsoring. Ensuite reprendre la matrice exhaustive et préparer une preuve de restauration uniquement sur une base PostgreSQL jetable identifiée, sans opération Neon/Render/production.

## Garde-fous
Aucune migration, aucun accès secret, aucun paiement/SMS réel, aucun déploiement, aucune fusion par l'agent, aucun changement de main.
