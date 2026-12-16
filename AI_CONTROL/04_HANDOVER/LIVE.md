# Relais IKA SÔ — 16/12/2026 — TASK-025

- Dépôt : `bkontao-crypto/Ika-so`.
- Branche d’intégration : `Nouvelle/Conception_de_sponsoring`, HEAD confirmé après PR #319 : `d18a5d9e63a951dda9ab7f3b9574034a8a2beafb`.
- PR #311 à #319 fusionnées par le propriétaire ; PR #266 reste ouverte vers `main`, hors périmètre.
- CI PR #316, run `49699634640` : tests unitaires + intégration PostgreSQL, Docker et Service Worker réussis.
- CI PR #318, run `49704148317` : tests unitaires + intégration PostgreSQL, Docker et Service Worker réussis.
- CI PR #319, run `49705291476` : tests unitaires + intégration PostgreSQL, Docker et Service Worker réussis.
- Couverture TASK-025 intégrée : pièces privées, délégations, rôles/sanctions, commissions, retraits, reset-link, permissions individuelles, offres/tarifs, rapprochement/remboursement des paiements, facturation des notifications/crédit manuel du portefeuille et six routes du Monetization Manager.
- PR #319 ajoute la matrice HTTP pour lecture, réglage global, module, catégorie, pays et simulation. Les rôles USER, MODERATOR, ADMIN sans droit, ADMIN avec tentative d’octroi individuel de `economie.modules` et ADMIN délégué `payments` sont refusés ; SUPERADMIN est autorisé ; les refus n'appellent pas le service. Le droit demeure SUPERADMIN-only/non délégable.
- PR #319 fusionnée au commit `d18a5d9e63a951dda9ab7f3b9574034a8a2beafb`. CI du run `49705291476` réussie sur les trois jobs. Les tests locaux ne sont pas revendiqués.
- Étape actuelle : réconciliation documentaire après PR #319 sur la branche `docs/task-025-reconcile-after-pr319-2026-12-16`. CURRENT_TASK et LIVE sont actualisés ; PR documentaire à ouvrir après contrôle du diff et de la CI.
- Suite après réconciliation : identifier dans le code la prochaine opération sensible non couverte par la matrice HTTP/SQL, sans dupliquer les domaines déjà prouvés. Poursuivre la matrice route → délégation → permission → service → SQL → audit.
- Restauration PostgreSQL : toujours suspendue jusqu'à identification d'une base jetable et autorisation explicite.
- Portée des PR #316 à #319 : tests et suivi uniquement ; aucun changement du code métier, permission, migration, donnée persistante, configuration, transaction financière réelle, réglage réel de monétisation, fournisseur, Neon/Render/production ou déploiement.

## Garde-fous

Un seul agent écrivain sur la tâche. Aucune fusion par l’agent, aucun déploiement, aucune opération Neon/Render/production, aucun paiement/SMS réel. Aucun travail sur `main`.
