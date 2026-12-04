# Carte de relais — IKA SÔ

## Mission active — TASK-025 / newsletter et notifications (04/12/2026)
- PR #147 fusionnée par le propriétaire ; garde anti-production de restauration PostgreSQL intégrée.
- PR #148 en brouillon : corrige le verrou de newsletter qui restait actif après un échec de lecture des abonnés, avant tout envoi.
- Fichiers code : server/services/stats.js, test/newsletter-send.test.js.
- Tests ajoutés : réservation libérée en cas d'erreur de lecture ; erreur initiale préservée si la libération échoue.
- CI PR #148 : à vérifier sur le HEAD final.
- Branche de travail : fix/task-025-newsletter-reservation-2026-12-04.
- Aucun e-mail réel, aucun accès Render/Neon/production, aucun secret, aucune migration, aucune fusion ni aucun déploiement.
- Prochaine action : lire la CI de PR #148, corriger les échecs éventuels, puis auditer les réessais et quotas de server/lib/notifier.js.

## Addendum — TASK-025 / portefeuille prépayé des notifications (04/12/2026)
- PR #164 ouverte pour revue : https://github.com/bkontao-crypto/Ika-so/pull/164.
- Branche : `feat/task-025-notification-wallet-prepaid-2026-12-04`.
- Le portefeuille XOF et la recharge via le fournisseur de paiement existant sont implémentés sur la branche ; les crédits sont ajoutés uniquement après webhook signé.
- Tarifs EMAIL/SMS/WHATSAPP désactivés et à zéro par défaut ; prix réglables par routes Superadmin. Débit après succès fournisseur uniquement ; solde insuffisant = aucun envoi.
- CI réussie sur le HEAD code `92319cdd2f6d4c6843f4c7ac12c7deef53ab2776` : `stamp-sw:check` OK, `npm test` : **942 réussis, 0 échec**. Aucun envoi, paiement, migration réelle, accès Render/Neon, merge ou déploiement.
- Revue de code : correction sur la branche du rapprochement Superadmin audité des réservations, du coût cumulé de tous les canaux actifs et du libellé des recharges dans l'historique.
- Reste : recette navigateur de l’écran Superadmin et du portefeuille, test PostgreSQL isolé et exercice de restauration sur base jetable.
