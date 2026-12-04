# TASK-025 — Atomicité des mutations Trust, modération et journal E09

Date : 4 décembre 2026

## Objectif
Éviter qu'une action sensible soit persistée si son journal d'audit échoue. Les mutations métier, le journal historique `ika_audit` et le journal de modération E09 `ika_moderation_audit` doivent utiliser le même client transactionnel PostgreSQL.

## Modifications
- `server/services/moderation-audit.js` : `log` accepte un client transactionnel facultatif ; la lecture reste sur la connexion principale.
- `server/services/index.js` : le journal E09 est construit avant les services Trust/modération et injecté dans ces services ainsi que dans les réglages Superadmin.
- `server/services/trust.js`
  - `decideProof) : lecture/verrouillage de la pièce, contrôle du statut et du dernier RCCM, mutation de la pièce, mise à jour du badge, audit historique et E09 atomiques.
  - `revokeBadge) : cible unique et vérifiée par `RETURNING), audit historique et E09 dans la transaction.
  - `blacklistAdd/remove) : liste noire, sanctions, fermeture des sessions et journaux atomiques.
  - `closeAlert` et `dismissCommentReports` : lignes affectées contrôlées, journaux atomiques.
- `server/services/moderation.js)
  - `decide), `setFeatured), `dismissReport), `hideComment), `setAccountStatus), `setStaffRole) : écriture E09 réalisée dans la transaction métier déjà existante.
  - Signalement/commentaire absent : 404 sans audit d'une action non réalisée.
- `server/services/superadmin-settings.js) : écriture du réglage et audit E09 regroupés dans une transaction.
- `server/routes/index.js) : suppression des 9 écritures E09 post-mutation qui ignoraient les erreurs via `.catch(() => {})`. Les routes n'annoncent plus une réussite avec une trace E09 manquante.
- Tests : pannes du journal historique et du journal E09, passage du client transactionnel, propagation des erreurs, vérification des cibles absentes et journalisation transactionnelle des réglages Superadmin.

## Limites de validation
Les tests ajoutés simulent la transaction des services et l'échec d'insertion de l'audit. Ils vérifient que l'erreur remonte et déclenche le chemin de rollback. Des tests PostgreSQL réels dédiés à ces services et des tests de concurrence restent nécessaires pour confirmer le rollback physique et les courses concurrentes.

## Validation finale
- CI pull_request #3404 / run `47358617879` réussie sur le HEAD `eee54a9cc22e584ed3404ffc96d52f9914b121ba`.
- `npm ci` réussi ; `npm run stamp-sw:check` réussi ; `npm test` : 936 réussis, 0 échec, 0 ignoré.
- La CI valide les tests ciblés de panne E09, les contrôles de transaction, les tests de décision RCCM actualisés et le parcours de réglages Superadmin.

## État opérationnel
- PR #155 en brouillon : https://github.com/bkontao-crypto/Ika-so/pull/155 ; ouverte, non fusionnée et mergeable.
- Aucun merge, déploiement, migration réelle, accès Render/Neon/production ni secret consulté.
