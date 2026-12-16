# Tâche courante — TASK-025 : matrice de sécurité des routes staff

- Date : 16/12/2026.
- Branche d’intégration : `Nouvelle/Conception_de_sponsoring`, PR #317 fusionnée au commit `6b3e66377ffdbc6f9ec414fbec4ce2974d5c0336` (PR #316 précédente également fusionnée).
- PR #311 à #316 : fusionnées par le propriétaire. PR #316 ajoute la couverture HTTP du rapprochement des paiements et du marquage des remboursements ; elle complète les preuves déjà ajoutées par #313/#314 sur les permissions individuelles.
- CI PR #316, run `49699634640` : tests unitaires et intégration PostgreSQL, Docker et Service Worker réussis.
- CI PR #313, run `49692158782` : test, Docker et Service Worker réussis.
- CI PR #314, run `49692353460` : test PostgreSQL, Docker et Service Worker réussis.
- Autorisation : EXEC-001 ACTIVE ; TASK-025 niveau A pour tests réversibles et documentation sur branche dédiée. Fusion réservée au propriétaire.
- Couverture déjà traitée et à ne pas dupliquer : pièces privées TASK-027/TASK-028 ; délégations Owner ; rôles/sanctions ; commissions apporteurs ; retraits ; reset-link ; permissions individuelles (PR #313/#314) ; offres et tarifs ; rapprochement et marquage des remboursements (PR #316).
- PR #316 couvre `GET /staff/payments/reconcile` et `POST /staff/payments/:id/refund` : USER, MODERATOR, ADMIN sans délégation et ADMIN avec délégation `payments` sont refusés ; SUPERADMIN est autorisé. `payments.manage` est `SUPER_ONLY` et `NON_DELEGABLE`. Aucun défaut d'accès effectif n'est établi.
- Portée de PR #316 : tests et suivi uniquement ; aucun code métier, permission, migration, donnée persistante, configuration, paiement/remboursement réel, déploiement ou opération fournisseur modifié. Aucun test local n'est revendiqué ; la CI est confirmée réussie.
- PR #266 reste ouverte vers `main`, hors périmètre.
- Nouvelle étape autorisée niveau A : couverture HTTP des quatre routes staff de facturation des notifications (vue, rapprochement de réservation, modification de tarifs, crédit manuel) ; branche de travail `test/task-025-notification-billing-http-2026-12-16`, PR à ouvrir vers la branche d'intégration après contrôle du diff et de la CI.
- Tests ajoutés dans `test/p0-security-http.test.js` ; refus attendu pour USER, MODERATOR, ADMIN sans délégation et ADMIN délégué `payments`, accès attendu pour SUPERADMIN. CI non encore vérifiée.
- Suite : poursuivre la matrice route → délégation → permission → service → SQL → audit sur les opérations sensibles non encore démontrées, en distinguant absence de preuve et défaut d'accès confirmé.
- Restauration PostgreSQL : toujours en attente d'une base jetable identifiée et d'une autorisation explicite.

## Garde-fous

Aucune fusion par l’agent, aucun déploiement, aucune opération Neon/Render/production, aucun paiement/SMS réel, aucun changement de `main`. Distinguer tests simulés, tests PostgreSQL et validation opérationnelle.
