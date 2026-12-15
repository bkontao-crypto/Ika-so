# Relais IKA SÔ — 15/12/2026 — TASK-025, couverture HTTP Badge Étoile

- Base de test : `Nouvelle/Conception_de_sponsoring` au commit `7f563875aec3c5425cf399721daeff4e348e1912`.
- Branche active : `audit/task-025-star-badge-http-matrix-2026-12-15`.
- Autorisation : EXEC-001 ACTIVE ; TASK-025, tests/corrections réversibles et documentation. Fusion réservée au propriétaire.
- PR #266 vers `main` laissée intacte.

## Lot en cours
- Lacune 1 : absence de test HTTP de la décision d'un dossier annonceur, notamment la permission additionnelle `trust.agency_badge` pour approuver une agence.
- Lacune 2 : absence de tests HTTP pour les actions Badge Étoile (étapes, pièces privées, décision, retrait, sweep/purge).
- Tests ajoutés dans `test/p0-security-http.test.js` : ADMIN trust habilité pour revue documentaire/étapes ; SUPERADMIN seul pour décision finale, retrait et sweep. Test no-store sur le document Badge.
- Test distinct de décision annonceur : délégation `agencies` requise ; approbation agence exige aussi `trust.agency_badge`.
- Modification limitée aux tests ; aucun code de production, migration ou règle métier modifiés.
- Commit tests : `c4de515ac010c15adca7fca92348069ec85bc026`.

## Suite
Ouvrir/contrôler la PR brouillon, suivre la CI, corriger les éventuels échecs. Ensuite poursuivre la matrice des autres actions de paiement et exports ; la restauration reste limitée à une base PostgreSQL jetable identifiée. Aucun accès Neon/Render/production.

## Garde-fous
Aucune fusion par l'agent, aucun déploiement, aucune migration réelle, aucun accès/changement Neon/Render/production, aucun secret, aucun paiement/SMS réel, aucun changement de `main`.
