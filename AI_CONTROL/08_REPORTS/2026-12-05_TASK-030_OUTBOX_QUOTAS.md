# Rapport TASK-030 — Outbox durable et quotas externes

Date : 05/12/2026  
Branche : `feature/task-030-notification-outbox-quotas-2026-12-05`  
Base : `main` `0a466c4a537f3f500950694b9c4bcd63505cf977`

## Résumé

TASK-029 est désormais intégrée à main (PR #188 fusionnée par le propriétaire). TASK-030 ajoute une file externe persistante, un worker réentrant et des quotas globaux en base. Les changements restent isolés sur la branche dédiée.

## Architecture livrée dans le dépôt

1. La notification interne et les trois tâches externes sont insérées dans la même transaction PostgreSQL ; insertion idempotente de trois tâches d'outbox indépendantes (EMAIL, SMS, WHATSAPP), une par canal.
2. Le worker revendique les tâches avec `FOR UPDATE SKIP LOCKED`, un propriétaire de bail et une échéance. Les tâches abandonnées sont récupérables après expiration du bail.
3. Chaque canal est livré séparément : le succès d'un canal ne fait pas recommencer un autre canal déjà envoyé.
4. Les quotas sont conservés en base et partagés entre les instances : e-mail une fois par heure et par type/personne ; SMS cinq fois par jour/personne.
5. Les erreurs relançables utilisent un backoff exponentiel, jusqu'à huit tentatives. Les tâches non éligibles sont SKIPPED ; les tentatives épuisées deviennent DEAD.

## Protection métier et données

- Corps des messages privés exclu du payload d'outbox.
- Consentement, préférences et vérification du téléphone contrôlés à la livraison.
- WhatsApp toujours limité à la décision finale Premium.
- Aucun changement aux pièces d'identité, au Badge Étoile, aux règles de conservation ou à la rétention.
- Migration 133 additive ; rollback refuse de supprimer des lignes d'outbox ou de quota.
- Livraison au moins une fois, pas exactement une fois : une fenêtre de panne entre l'acceptation fournisseur et le marquage SENT peut produire un doublon. Les adaptateurs actuels ne partagent pas tous une fonction d'idempotence fournisseur.
- Aucun nettoyage automatique des files et quotas : la rétention reste à définir séparément.

## Vérifications

CI PR #189 : run #47562045638, job #145805309980, HEAD `0fe760f7f4e8eb17fd11c5099edd65e6cab3140a` : `npm ci` réussi ; `stamp-sw:check` réussi ; `npm test` 1014 réussis, 0 échec, 0 ignoré. Le test PostgreSQL jetable confirme l'application de la migration 133, l'atomicité de l'insertion, le traitement multi-canal et les quotas concurrents. Les tests ajoutés sont :
- `test/notification-outbox.test.js`
- `test/notification-outbox-atomic.test.js`
- `test/notification-quota.test.js`\n- `test/notification-outbox-pg.test.js` (PostgreSQL jetable : migration, atomicité, worker et quotas concurrents)

Aucun appel réel fournisseur, aucune migration appliquée, aucun accès à une base de production, aucun déploiement ou fusion.
