# Audit du 13/12/2026 — corrections (branche `Correction-audit-13-12-2026`)

- Base : `main` `f84de2a`. Autorisation : propriétaire, 13/12/2026 (corriger en local puis pousser sur cette branche). Aucune fusion, aucun déploiement ; une migration additive (136) ajoutée au second lot, exécutée seulement sur base jetable.
- Verrou `CURRENT_TASK.md` et `LIVE.md` non modifiés (TASK-025 / TASK-050 en cours, fichiers touchés par la PR #266).
- Tests : `npm test` 1187/1187 sur PostgreSQL 16 jetable (base neuve). Navigateur : connexion inchangée (1280 et 390 px), hors connexion, `/whatsapp` visiteur, suppression de compte Google.

## Corrigé
A-01 à A-11, A-14 à A-22, A-26 à A-34 (premier lot).

## Second lot (14/12, soir)
- A-08 : ancien retour Android par ticket coupé par défaut (`GOOGLE_APP_BROWSER_LOGIN=true` pour le réactiver). Plus aucun lien ne peut connecter quelqu'un à un autre compte.
- A-13 : échecs de connexion conservés en base (hachés).
- A-14 : contrôle du statut aussi en base.
- A-23 : réglage jamais enregistré et formules sans droit renvoient une valeur vide.
- A-24 : 24 index sur les tables qui grossissent (choix par usage, sans mesure sur la production).
- A-25 : déjà documenté dans `migrations/README.md`.
- **Migration 136** (additive, retour arrière testé). Appliquée automatiquement au démarrage du serveur lors d'un déploiement ; aucune base réelle touchée. Numéro 135 laissé à la PR #266.

## A-12 (14/12, accord du propriétaire)
- Purge quotidienne ajoutée, **coupée par défaut** (`RETENTION_AUTO=PURGER`). Les annonces sont exclues (« aucune suppression définitive ») et restent à la commande manuelle.
- Avant activation : validation juridique des durées, simulation `node scripts/retention.mjs`, sauvegarde vérifiée. Les fichiers orphelins restent à nettoyer à la main.

## Restant
- A-13 : les autres limites par adresse restent en mémoire.

## Changements de comportement à valider
- WhatsApp annonceur : numéro vérifié, annonce en ligne, destinataire l'ayant contacté, `WHATSAPP_CRM_DAILY_LIMIT` (20), `WHATSAPP_CRM_TEMPLATES` (vide = aucun modèle).
- Compte Google : reconnexion depuis moins de 10 minutes pour supprimer le compte.
- Listes anonymisation / purge de `server/services/rights.js` : à faire valider juridiquement.
- `/api/health` public ne renvoie plus que `{ ok }`.

## Avant fusion
La PR #266 entre en conflit sur `public/js/pages/listing.js`, `server/services/index.js`, `public/sw.js` (ce dernier : relancer `npm run stamp-sw`).
