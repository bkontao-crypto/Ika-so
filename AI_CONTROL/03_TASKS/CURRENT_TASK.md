# Tâche courante — TASK-025 : matrice de sécurité des routes staff

- Date : 16/12/2026.
- Branche d’intégration : `Nouvelle/Conception_de_sponsoring`, HEAD confirmé au commit de fusion PR #319 : `d18a5d9e63a951dda9ab7f3b9574034a8a2beafb` (PR #318 : `47c9ab80d8bc1fba03a38a240a0e7d86aa4ea416`).
- PR #311 à #319 : fusionnées par le propriétaire. PR #316 couvre le rapprochement/remboursement ; PR #318 couvre la facturation des notifications et le crédit manuel du portefeuille ; PR #319 couvre les commandes du Monetization Manager.
- CI PR #316, run `49699634640` : tests unitaires et intégration PostgreSQL, Docker et Service Worker réussis.
- CI PR #318, run `49704148317` : tests unitaires et intégration PostgreSQL, Docker et Service Worker réussis.
- CI PR #319, run `49705291476` : tests unitaires et intégration PostgreSQL, Docker et Service Worker réussis.
- CI PR #313, run `49692158782` : test, Docker et Service Worker réussis.
- CI PR #314, run `49692353460` : test PostgreSQL, Docker et Service Worker réussis.
- Autorisation : EXEC-001 ACTIVE ; TASK-025 niveau A pour tests réversibles et documentation sur branche dédiée. Fusion réservée au propriétaire.
- Couverture déjà traitée et à ne pas dupliquer : pièces privées TASK-027/TASK-028 ; délégations Owner ; rôles/sanctions ; commissions apporteurs ; retraits ; reset-link ; permissions individuelles (PR #313/#314) ; offres et tarifs ; rapprochement et marquage des remboursements (PR #316) ; facturation des notifications et crédit manuel (PR #318) ; lecture, réglages global/module/catégorie/pays et simulation du Monetization Manager (PR #319).
- PR #316 couvre `GET /staff/payments/reconcile` et `POST /staff/payments/:id/refund` : USER, MODERATOR, ADMIN sans délégation et ADMIN avec délégation `payments` sont refusés ; SUPERADMIN est autorisé. `payments.manage` est `SUPER_ONLY` et `NON_DELEGABLE`. Aucun défaut d'accès effectif n'est établi.
- PR #318 couvre les routes de facturation des notifications et le crédit manuel du portefeuille : refus des rôles/délégations non autorisés, accès SUPERADMIN ; aucun défaut d'accès effectif n'est établi.
- PR #319 couvre les six routes du Monetization Manager : lecture, réglage global, module, catégorie, pays et simulation ; refus USER, MODERATOR, ADMIN sans droit, ADMIN avec tentative d'octroi individuel simulé et ADMIN délégué `payments`, accès SUPERADMIN ; aucun service atteint après refus. Le droit `economie.modules` reste SUPERADMIN-only/non délégable.
- PR #319 fusionnée au commit `d18a5d9e63a951dda9ab7f3b9574034a8a2beafb`. CI run `49705291476` réussie sur les trois jobs : tests unitaires + intégration PostgreSQL, Docker et Service Worker.
- PR #266 reste ouverte vers `main`, hors périmètre.
- Suite : poursuivre la matrice route → délégation → permission → service → SQL → audit sur les opérations sensibles non encore démontrées, en distinguant absence de preuve et défaut d'accès confirmé. Identifier la prochaine lacune dans le code de la branche d'intégration avant de choisir un nouveau lot.
- Restauration PostgreSQL : toujours en attente d'une base jetable identifiée et d'une autorisation explicite.

## Garde-fous

Aucune fusion par l’agent, aucun déploiement, aucune opération Neon/Render/production, aucun paiement/SMS réel, aucun changement de `main`. Distinguer tests simulés, tests PostgreSQL et validation opérationnelle.
