# Tâche courante — TASK-025 : matrice de sécurité des routes staff

- Date : 16/12/2026.
- Branche d’intégration : `Nouvelle/Conception_de_sponsoring`, HEAD vérifié après fusion de PR #313 : `4e0ed349d99f6c7ef2cd032bad98abcd75a17106`.
- PR #311, #312 et #313 : fusionnées par le propriétaire. PR #313 porte les tests HTTP des routes de permissions individuelles.
- Branche de travail actuelle : `test/task-025-permission-grants-audit-rollback-pg-2026-12-16`, commit de test PostgreSQL `ade6a9679cf88c665521ce709253c1d4431c9369`.
- Autorisation : EXEC-001 ACTIVE ; TASK-025 niveau A pour tests réversibles et documentation sur branche dédiée. Fusion réservée au propriétaire.
- Lot précédent (#313) : `test/permission-grants-http.test.js` couvre GET/list, grant et revoke ; refus USER/MODERATOR/ADMIN avant SQL ; parcours SUPERADMIN ; audit transactionnel simulé ; permission non délégable refusée.
- CI post-fusion #313, run `49692158782` : Docker et Service Worker réussis ; job `test` encore en cours au dernier contrôle. Ne pas déclarer le run entièrement vert avant sa conclusion.
- Nouveau lot : `test/permission-grants-audit-rollback-pg.test.js` force un échec réel d'insertion dans `ika_audit` via trigger PostgreSQL ciblé sur l'acteur de test ; vérifie que l'octroi et le retrait sont chacun annulés avec leur audit, puis qu'ils réussissent après retrait du trigger.
- Le nouveau test utilise exclusivement `DATABASE_URL_TEST` et refuse toute base dont le nom ne contient pas `test`. La CI doit fournir la preuve d'exécution PostgreSQL ; aucun test local n'est revendiqué.
- Portée limitée aux tests et au suivi ; aucun code applicatif, permission, migration, donnée persistante, configuration, paiement réel ou opération fournisseur modifié.
- PR #266 reste ouverte vers `main`, hors périmètre.
- Couverture déjà traitée et à ne pas dupliquer : pièces privées TASK-027/TASK-028 ; délégations Owner ; rôles/sanctions ; décisions de commissions ; retraits ; reset-link ; permissions individuelles (PR #313).
- Suite après ce lot : reprendre la matrice route → délégation → permission → service → SQL → audit sur les opérations sensibles non encore démontrées, sans confondre manque de test et défaut d'accès confirmé.
- Restauration PostgreSQL : toujours en attente d'une base jetable identifiée et d'une autorisation explicite.

## Garde-fous

Aucune fusion par l’agent, aucun déploiement, aucune opération Neon/Render/production, aucun paiement/SMS réel, aucun changement de `main`. Distinguer tests simulés, tests PostgreSQL et validation opérationnelle.
