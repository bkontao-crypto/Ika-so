# Tâche courante — TASK-025 : matrice de sécurité des routes staff

- Date : 16/12/2026.
- Branche d’intégration : `Nouvelle/Conception_de_sponsoring`, base du lot actuel `c9fc12fd18fcb50cf0a0617be6a40d0b206ce53a` (fusion de PR #315).
- PR #311 à #315 : fusionnées par le propriétaire. PR #313 couvre les routes HTTP des permissions individuelles ; PR #314 apporte la preuve PostgreSQL du rollback de leur octroi/retrait si l'audit échoue ; PR #315 réconcilie le suivi.
- CI PR #313, run `49692158782` : test, Docker et Service Worker réussis.
- CI PR #314, run `49692353460` : test PostgreSQL, Docker et Service Worker réussis.
- Autorisation : EXEC-001 ACTIVE ; TASK-025 niveau A pour tests réversibles et documentation sur branche dédiée. Fusion réservée au propriétaire.
- Couverture déjà traitée et à ne pas dupliquer : pièces privées TASK-027/TASK-028 ; délégations Owner ; rôles/sanctions ; commissions apporteurs ; retraits ; reset-link ; permissions individuelles (PR #313/#314) ; offres et tarifs.
- Nouveau lot en cours : test HTTP des routes `GET /staff/payments/reconcile` et `POST /staff/payments/:id/refund`. Il vérifie que USER, MODERATOR, ADMIN sans délégation et ADMIN avec délégation `payments` sont refusés, et que SUPERADMIN est autorisé. Le code actuel déclare `payments.manage` non délégable et la délégation de module ne la confère pas.
- Test ajouté dans `test/p0-security-http.test.js`, commit `c5eb50aab62130d553ef190120d59406829fb154`. Test non exécuté localement ; CI à contrôler après ouverture de la PR. Aucun défaut d'accès effectif n'est affirmé.
- Portée du lot : tests et suivi uniquement ; aucun code métier, permission, migration, donnée persistante, configuration, paiement réel ou opération fournisseur modifié.
- PR #266 reste ouverte vers `main`, hors périmètre.
- Suite : poursuivre la matrice route → délégation → permission → service → SQL → audit sur les opérations sensibles non encore démontrées, en distinguant absence de preuve et défaut d'accès confirmé.
- Restauration PostgreSQL : toujours en attente d'une base jetable identifiée et d'une autorisation explicite.

## Garde-fous

Aucune fusion par l’agent, aucun déploiement, aucune opération Neon/Render/production, aucun paiement/SMS réel, aucun changement de `main`. Distinguer tests simulés, tests PostgreSQL et validation opérationnelle.
