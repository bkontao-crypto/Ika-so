# Tâche courante — TASK-025 : matrice de sécurité des routes staff

- Date : 16/12/2026.
- Branche d’intégration : `Nouvelle/Conception_de_sponsoring`, PR #318 fusionnée au commit `47c9ab80d8bc1fba03a38a240a0e7d86aa4ea416`.
- PR #311 à #318 : fusionnées par le propriétaire. PR #316 couvre le rapprochement/remboursement ; PR #318 couvre la facturation des notifications et le crédit manuel du portefeuille.
- CI PR #316, run `49699634640` : tests unitaires et intégration PostgreSQL, Docker et Service Worker réussis.
- CI PR #313, run `49692158782` : test, Docker et Service Worker réussis.
- CI PR #314, run `49692353460` : test PostgreSQL, Docker et Service Worker réussis.
- Autorisation : EXEC-001 ACTIVE ; TASK-025 niveau A pour tests réversibles et documentation sur branche dédiée. Fusion réservée au propriétaire.
- Couverture déjà traitée et à ne pas dupliquer : pièces privées TASK-027/TASK-028 ; délégations Owner ; rôles/sanctions ; commissions apporteurs ; retraits ; reset-link ; permissions individuelles (PR #313/#314) ; offres et tarifs ; rapprochement et marquage des remboursements (PR #316) ; facturation des notifications (PR #318).
- PR #316 couvre `GET /staff/payments/reconcile` et `POST /staff/payments/:id/refund` : USER, MODERATOR, ADMIN sans délégation et ADMIN avec délégation `payments` sont refusés ; SUPERADMIN est autorisé. `payments.manage` est `SUPER_ONLY` et `NON_DELEGABLE`. Aucun défaut d'accès effectif n'est établi.
- Portée de PR #316 : tests et suivi uniquement ; aucun code métier, permission, migration, donnée persistante, configuration, paiement/remboursement réel, déploiement ou opération fournisseur modifié. Aucun test local n'est revendiqué ; la CI est confirmée réussie.
- PR #266 reste ouverte vers `main`, hors périmètre.
- PR #318 fusionnée ; CI run `49704148317` réussie sur tests unitaires + intégration PostgreSQL, Docker et Service Worker.
- Nouvelle étape autorisée niveau A : couverture HTTP des commandes du Monetization Manager (lecture, interrupteur global, module, catégorie, pays et simulation), avec refus USER, MODERATOR, ADMIN sans droit, ADMIN avec octroi individuel simulé et ADMIN délégué `payments` ; accès SUPERADMIN seulement.
- Branche de travail : `test/task-025-monetization-manager-http-2026-12-16`, basée sur le commit d'intégration `47c9ab80d8bc1fba03a38a240a0e7d86aa4ea416`. PR #319 ouverte vers `Nouvelle/Conception_de_sponsoring` ; run push `49705291476` en cours sur le HEAD `8d99bad82525ca1c42b8ce2262a4c1d47966b87c`. CI finale à vérifier.
- Suite : poursuivre la matrice route → délégation → permission → service → SQL → audit sur les opérations sensibles non encore démontrées, en distinguant absence de preuve et défaut d'accès confirmé.
- Restauration PostgreSQL : toujours en attente d'une base jetable identifiée et d'une autorisation explicite.

## Garde-fous

Aucune fusion par l’agent, aucun déploiement, aucune opération Neon/Render/production, aucun paiement/SMS réel, aucun changement de `main`. Distinguer tests simulés, tests PostgreSQL et validation opérationnelle.
