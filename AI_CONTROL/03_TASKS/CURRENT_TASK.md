# Tâche courante — TASK-025, lot 3 : contrôles HTTP des sauvegardes

- Date : 11/12/2026.
- Base : `main` au commit `f3245cf3195aa865a0fba2ead3496882ca28bca7` (PR #245 fusionnée).
- Autorisation : EXEC-001 ACTIVE ; corrections réversibles, tests et documentation sur branche dédiée. Aucun merge, déploiement, accès Render/Neon/production, secret, paiement réel ni restauration de production.
- Branche : `audit/task-025-batch-3-2026-12-11`.
- PR : #246 brouillon.
- Objectif : renforcer la preuve HTTP des routes Owner de sauvegarde, dans la priorité TASK-025.
- Test ajouté : `test/owner-backups-access-http.test.js`, avec vrai routeur, vrai service `createStats`, vraies fonctions `can` et `NON_DELEGABLE`, stockage et moteur backup simulés.
- Cas : ADMIN refusé sur les quatre routes sans effet SQL/fichier/audit ; SUPERADMIN peut utiliser les quatre parcours et actions manuelles journalisées.
- CI initiale #5027 : 1129/1130 tests réussis ; un échec du nouveau test venait de l'assertion stricte `error === undefined` alors que le routeur retourne `error: null` en succès. Aucun échec de permission n'a été constaté.
- Correctif appliqué : assertion normalisée `out.error ?? undefined`. Commit : `7847506e183b5d44ec5882c336e517141b445650`.
- CI de contrôle #5029 : en cours sur ce HEAD ; attendre le résultat complet (tests + build Docker).
- Inventaire statique antérieur : 226 endpoints runtime, 225 déclarations, 123 gardes explicites et 102 contrôles délégués au service. La matrice exhaustive reste ouverte.
- Limites : aucun test local exécuté ; DB et exécuteur backup simulés ; aucune restauration PostgreSQL réelle testée. Aucun accès Render/Neon/production, migration ou donnée réelle.
- Après CI réussie : réviser le diff et poursuivre les contrôles ciblés. Aucun merge automatique.
