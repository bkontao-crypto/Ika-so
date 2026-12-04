# TASK-025 — Atomicité des mutations Trust et modération

Date : 4 décembre 2026

## Objectif
Éviter qu'une action sensible soit persistée si l'écriture de son journal d'audit échoue. Les mutations et `accounts.audit` doivent utiliser le même client transactionnel PostgreSQL.

## Modifications sur la branche
- `server/services/trust.js`
  - `decideProof` : verrouille la pièce, contrôle son statut et le dernier RCCM dans la transaction ; mutation de la pièce, mise à jour du badge et audit partagent la transaction.
  - `revokeBadge` : contrôle la cible par `RETURNING`, refuse les cibles ambiguës ou inexistantes, puis journalise dans la transaction.
  - `blacklistAdd` : ajout de la liste noire, sanctions des comptes trouvés, fermeture des sessions et audit atomiques.
  - `blacklistRemove` : suppression vérifiée par `RETURNING` et audit atomique.
  - `closeAlert` et `dismissCommentReports` : contrôle du nombre de lignes touchées et audit dans la même transaction.
- `server/services/moderation.js`
  - `dismissReport` : UPDATE ... RETURNING, 404 si le signalement n'existe pas, audit dans la transaction.
  - `hideComment` : masquage et audit dans la même transaction.
- `test/trust-moderation-audit-atomic.test.js`
  - Tests de panne d'audit pour décision de pièce, révocation, ajout/retrait de blacklist, classement de signalement et masquage de commentaire.
  - Vérification que les opérations utilisent le client transactionnel et que l'erreur d'audit remonte, provoquant le rollback.

## Limites
Les tests ajoutés ici simulent le contrat transactionnel du service et la propagation d'une erreur d'audit. Une validation supplémentaire par tests PostgreSQL réels et tests de concurrence reste nécessaire pour verrouillage, rollback effectif et courses entre décisions.

## Validation et sécurité opérationnelle
- PR en brouillon, aucun merge.
- Aucun déploiement, aucune migration réelle, aucun accès Render/Neon/production et aucun secret consulté.
- Résultat CI à confirmer sur le HEAD final de cette PR.
