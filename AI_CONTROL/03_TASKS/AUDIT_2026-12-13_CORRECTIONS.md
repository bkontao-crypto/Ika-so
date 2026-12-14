# Audit du 13/12/2026 — corrections (branche `Correction-audit-13-12-2026`)

- Base : `main` `f84de2a`. Autorisation : propriétaire, 13/12/2026 (corriger en local puis pousser sur cette branche). Aucune fusion, aucun déploiement, aucune migration.
- Verrou `CURRENT_TASK.md` et `LIVE.md` non modifiés (TASK-025 / TASK-050 en cours, fichiers touchés par la PR #266).
- Tests : `npm test` 1183/1183 sur PostgreSQL 16 jetable (base neuve). Navigateur : connexion inchangée (1280 et 390 px), hors connexion, `/whatsapp` visiteur, suppression de compte Google.

## Corrigé
A-01 à A-11, A-14 à A-22, A-26 à A-34.

## Non corrigé ou partiel
- A-12 purge automatique : reste manuelle (`scripts/retention.mjs`) ; validation juridique des durées requise.
- A-13 limites en mémoire : inchangé (une persistance demande une migration).
- A-23 erreurs console : seul `/whatsapp` visiteur traité.
- A-24 index des clés étrangères : non ajoutés, à décider après mesure.
- A-25 trou de numérotation 125-131 et retours arrière manquants : constaté, rien renuméroté.
- A-14 : liste fermée côté serveur, sans contrainte en base.
- A-08 : reste possible par lien `ikaso://` envoyé à une personne non connectée ayant l'application (fenêtre de 60 s) ; le correctif complet demande de recompiler Android.

## Changements de comportement à valider
- WhatsApp annonceur : numéro vérifié, annonce en ligne, destinataire l'ayant contacté, `WHATSAPP_CRM_DAILY_LIMIT` (20), `WHATSAPP_CRM_TEMPLATES` (vide = aucun modèle).
- Compte Google : reconnexion depuis moins de 10 minutes pour supprimer le compte.
- Listes anonymisation / purge de `server/services/rights.js` : à faire valider juridiquement.
- `/api/health` public ne renvoie plus que `{ ok }`.

## Avant fusion
La PR #266 entre en conflit sur `public/js/pages/listing.js`, `server/services/index.js`, `public/sw.js` (ce dernier : relancer `npm run stamp-sw`).
