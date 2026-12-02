# TASK-016 — Correction du gel de durée des campagnes sponsorisées

Date : 2026-12-02  
Décision propriétaire : **Option B** — le compteur contractuel est gelé pendant une pause ; la durée exacte de pause est ajoutée à la date de fin à la reprise.

## Comportement retenu
- Seules les campagnes payées (sponsorship_order_id renseigné) utilisent le mécanisme de gel.
- À la transition ACTIVE → PAUSED, le serveur enregistre pause_started_at.
- La campagne PAUSED n'est pas renvoyée par le service public, qui ne sert que les campagnes ACTIVE.
- À la transition PAUSED → ACTIVE, une transaction verrouille la ligne, calcule la durée écoulée depuis pause_started_at, décale ends_at de cette durée, ajoute la durée au cumul paused_duration_ms, puis efface pause_started_at.
- Les reprises répétées cumulent les durées successives.
- Une campagne terminée reste irréactivable.
- Les campagnes payées ne peuvent plus voir leurs dates contractuelles changées par l'édition générique du Superadmin ; seul le cycle de vie de pause/reprise peut les ajuster.
- Une campagne payée déjà PAUSED sans pause_started_at est bloquée à la reprise avec un message explicite : la date historique est inconnue et doit être examinée manuellement. Aucune date n'est supposée.

## Changements préparés
- migrations/115_sponsored_campaign_pause_freeze.sql : ajout de pause_started_at et paused_duration_ms, sans backfill fictif.
- scripts/rollback/115_sponsored_campaign_pause_freeze_down.sql : rollback refusé si un historique de pause a été enregistré.
- server/services/stats.js : transitions transactionnelles avec verrouillage FOR UPDATE, gel/reprise et verrouillage des dates contractuelles en édition.
- test/agency-subscriptions-service-pg.test.js : scénarios de pause, exclusion de la diffusion, prolongation de deux heures, deuxième pause de trente minutes et refus de modification manuelle de la date de fin.
- CURRENT_TASK.md et LIVE.md : suivi de la décision et de la correction.

## Limites / points non réalisés
- Tests non exécutés dans cette session ; le test PostgreSQL nécessite une base de test jetable et la configuration de test du dépôt.
- Migration 115 non exécutée sur aucune base.
- Les campagnes déjà en pause avant la migration sans timestamp ne peuvent pas être réparées automatiquement ; elles doivent être examinées manuellement.
- Les autres écarts du rapport d'audit sponsoring (annonces expirées, compteur d'impressions, formulaire visuel/lien, webhook, expiration automatique) restent ouverts.

## Garde-fous
Branche de correction dédiée et PR en brouillon. Aucun merge, aucune migration réelle, aucun changement de configuration commerciale, aucune modification Neon/Render et aucun déploiement.
