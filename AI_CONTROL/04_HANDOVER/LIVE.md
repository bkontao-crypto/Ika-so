# Relais IKA SÔ — 15/12/2026 — TASK-025, atomicité des audits apporteurs

- Dépôt : bkontao-crypto/Ika-so.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, HEAD `e9fd24a947d6f1ce7ec25f040bffb153de5c67e9` (PR #303 fusionnée par le propriétaire).
- Branche de travail : `fix/task-025-referral-audit-atomicity-2026-12-15`, issue du HEAD d'intégration ci-dessus.
- Autorisation : EXEC-001 ACTIVE, TASK-025 ; corrections réversibles, tests et documentation ; fusion réservée au propriétaire.

## Constat confirmé
Dans `server/services/referral.js`, les opérations `saveSettings`, `saveRate`, `decidePartner`, `decideCommission` et `decideDispute` effectuaient leur écriture métier dans une transaction ou via un service transactionnel, puis écrivaient l'audit séparément. Une erreur d'audit pouvait donc laisser une mutation enregistrée sans sa trace correspondante.

La revue a également confirmé que la permission `economie.commissions` est désormais dans `NON_DELEGABLE` avec les autres permissions économiques ; les anciennes notes d'audit qui la décrivaient comme délégable ne reflètent plus le code actuel.

## Correction proposée sur la branche
- `referral.js` : passer le client transactionnel au journal d'audit et regrouper mutation, événements, synchronisation du journal financier et audit dans la même transaction pour les cinq méthodes.
- `superadmin-settings.js` : permettre à `set` de réutiliser un client transactionnel fourni, tout en conservant le comportement transactionnel existant des appels qui n'en fournissent pas.
- `test/referral-audit-atomic.test.js` : vérifier, pour les cinq opérations, que l'audit reçoit le même client transactionnel et que son échec fait échouer la transaction ; vérifier aussi que les notifications restent après validation.
- Aucune modification de permission, migration, données ou routes. Les tests PostgreSQL existants des parcours apporteurs restent complémentaires ; aucun test local n'est revendiqué.

## Suite
1. Contrôler la CI sur le HEAD exact de la PR.
2. Corriger tout échec sur cette même branche.
3. Après fusion par le propriétaire, reprendre les autres routes sensibles de la matrice TASK-025.
4. La preuve de restauration reste conditionnée à une base PostgreSQL jetable identifiée et à une autorisation explicite.

## Garde-fous
Aucune modification de `main`, aucun déploiement, aucun accès/changement Neon/Render/production, aucun secret, aucun paiement réel, aucune restauration réelle.
