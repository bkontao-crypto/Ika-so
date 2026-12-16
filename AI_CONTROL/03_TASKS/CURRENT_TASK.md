# Tâche courante — TASK-025 : matrice de sécurité des routes staff

- Date : 16/12/2026.
- Branche d’intégration : `Nouvelle/Conception_de_sponsoring`, HEAD vérifié après fusion de PR #314 : `b49ca597958ae6c5cfc58f2ab451943b82cb6136`.
- PR #311, #312, #313 et #314 : fusionnées par le propriétaire. PR #313 couvre les routes HTTP des permissions individuelles ; PR #314 apporte la preuve PostgreSQL de rollback de leur octroi/retrait si l'audit échoue.
- CI post-fusion #313, run `49692158782` : test, Docker et Service Worker réussis.
- CI PR #314, run `49692353460` : test (avec intégration PostgreSQL), Docker et Service Worker réussis.
- Lot #314 : `test/permission-grants-audit-rollback-pg.test.js` force une erreur d'insertion dans `ika_audit` via trigger PostgreSQL ciblé ; vérifie que l'octroi et le retrait échoués sont annulés avec leur audit, puis que les deux opérations réussissent après retrait du trigger.
- Le test PostgreSQL utilise exclusivement `DATABASE_URL_TEST` et refuse une base dont le nom ne contient pas `test`. Exécution CI confirmée ; aucun test local n'est revendiqué.
- Portée des PR #313/#314 : tests et suivi uniquement ; aucun code métier, permission, migration, donnée persistante, configuration, paiement réel ou opération fournisseur modifié.
- Autorisation : EXEC-001 ACTIVE ; TASK-025 niveau A pour tests réversibles et documentation sur branche dédiée. Fusion réservée au propriétaire.
- PR #266 reste ouverte vers `main`, hors périmètre.
- Couverture déjà traitée et à ne pas dupliquer : pièces privées TASK-027/TASK-028 ; délégations Owner ; rôles/sanctions ; décisions de commissions ; retraits ; reset-link ; permissions individuelles (PR #313/#314).
- Suite : poursuivre la matrice route → délégation → permission → service → SQL → audit sur les opérations sensibles non encore démontrées, en distinguant absence de preuve et défaut d'accès confirmé.
- Restauration PostgreSQL : toujours en attente d'une base jetable identifiée et d'une autorisation explicite.

## Garde-fous

Aucune fusion par l’agent, aucun déploiement, aucune opération Neon/Render/production, aucun paiement/SMS réel, aucun changement de `main`. Distinguer tests simulés, tests PostgreSQL et validation opérationnelle.
