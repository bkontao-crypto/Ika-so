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

## Addendum CI et revue — correction PR #164 (04/12/2026)
- Échecs CI initiaux : adresse e-mail de test invalide (`.local`, puis espace dans le nom utilisé comme partie locale) ; fixture de rapprochement qui masquait une réservation déjà traitée au lieu de laisser le service retourner le conflit attendu.
- Corrections : adresse e-mail synthétique normalisée sur `example.test` ; fixture idempotente corrigée.
- Écarts de revue corrigés : conservation des limites anti-doublon si le fournisseur a accepté l'envoi mais que le débit échoue ; conservation/anonymisation des comptes ayant des mouvements de portefeuille ; export du solde, du journal et des réservations ; affichage des instructions de paiement sans URL de redirection.
- Écarts précédemment signalés confirmés dans le code : rapprochement Superadmin des réservations, contrôle du coût cumulé des canaux activés et libellé dédié des recharges dans l'historique. Les 7 fils de revue correspondants ont été résolus.
- CI GitHub Actions du HEAD `56b4bce986b4dd690d30fcbfa802caa186729bf9`, run #3680 : `npm ci` OK, `stamp-sw:check` OK, `npm test` : **945 réussis, 0 échec, 0 ignoré**.
- Aucun paiement ni envoi réel, aucune migration production, aucun accès Render/Neon, aucun merge ni déploiement. Recette navigateur et test PostgreSQL isolé en production restent interdits ; la CI utilise une base jetable.
