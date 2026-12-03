# TASK-025 — Audit des contrôles de services et délégations staff

Date : 3 décembre 2026  
Branche : `audit/task-025-staff-service-coverage-2026-12-03`  
Base : `main` au commit `041db6d98b993d1c7e8d3d05d3beb9397db7e2cc`  
Autorisation : EXEC-001 active — corrections réversibles, tests et documentation sur branche dédiée.

## Objectif
Poursuivre TASK-024 après la fusion de la PR #140 : rapprocher chaque route staff de sa garde de rôle, de sa permission métier et, lorsqu'elle relève du Owner Center, de son module explicitement délégué.

## Écarts corrigés

### 1. Ajout groupé de quartiers non atomique
- Fichier : `server/services/places.js`.
- Constat : `createZones` annonçait une opération « tout ou rien » mais exécutait les insertions successivement hors transaction.
- Correction : validation et insertions exécutées dans `db.transaction`, avec une connexion unique ; un échec SQL provoque le rollback du lot.
- Test : `test/places.test.js` simule l'échec de la deuxième insertion et vérifie qu'aucune insertion n'est validée et qu'aucun audit de succès n'est écrit.

### 2. Routes partenaires sans délégation Owner
- Fichier : `server/routes/index.js`.
- Constat : les six routes partenaires contrôlaient la permission `contenu.gerer` dans le service, mais ne vérifiaient pas la délégation Owner `partners` pourtant déclarée dans `DELEGABLE_MODULES` et dans le menu Owner.
- Correction : `requireOwnerModule("partners")` est désormais requis sur les six routes ; la permission `contenu.gerer` reste obligatoire dans le service.
- Tests : `test/p0-owner-gates-http.test.js` vérifie USER, MODERATOR, ADMIN sans module, ADMIN avec permission seule, ADMIN avec module sans permission, ADMIN avec les deux, et SUPERADMIN.

## État des contrôles
- Inventaire : 216 endpoints runtime / 215 déclarations statiques.
- Répartition après correction : 119 déclarations à garde explicite / 96 contrôles au niveau service.
- CI code : run #3128, HEAD `780668bfb8b39a548e1423e2bfbcb00abf9d64e7` — 913 tests réussis, 0 échec, 0 ignoré ; `npm ci` et `stamp-sw:check` réussis.
- CI post-fusion de TASK-024 : run #3117 réussi.

## PR de suivi
PR #141 ouverte en brouillon : https://github.com/bkontao-crypto/Ika-so/pull/141. Elle attend la validation CI finale du HEAD courant et la revue du propriétaire.

## Périmètre restant
1. Revue individuelle des 96 appels de service encore classés comme garde déléguée.
2. Compléter les tests HTTP positifs/négatifs pour les 216 endpoints et les combinaisons de rôles, modules et permissions.
3. Vérifier les flux de refus, erreurs, limites, journalisation et isolation des données.
4. Mettre à jour les matrices et le rapport Phase 0 après chaque lot.

## Exclusions
Aucune fusion ni déploiement par l'agent ; aucune migration réelle ; aucun accès/changement Render, Neon ou production ; aucun secret lu ; aucun paiement ou SMS réel ; aucune restauration sur production. Le propriétaire conserve la validation de la PR, la fusion et le déploiement.
