# Relais IKA SÔ — 15/12/2026 — TASK-025

- Dépôt : `bkontao-crypto/Ika-so`.
- Branche d’intégration : `Nouvelle/Conception_de_sponsoring`, HEAD `9207d543b65cdb74a1f5bcde9c8c3e22fae919fe`.
- Dernière livraison : PR #306 fusionnée par le propriétaire ; CI #49482762120 verte sur tests PostgreSQL, Docker et Service Worker.
- Portée livrée par #306 : parcours HTTP autorisé des routes de configuration MFA du personnel par un SUPERADMIN avec session MFA vérifiée, lecture des paramètres, transitions autorisées et contrôle `Cache-Control: no-store`.
- Portée antérieure de #304 : atomicité mutation/audit des cinq opérations du programme d’apporteurs ; notifications après commit.
- Limite de preuve de #304 : les nouveaux tests d’atomicité simulent le rollback ; aucun rollback PostgreSQL spécifique n’est démontré par ces tests.
- PR #306 fusionnée ; aucune nouvelle PR de correction n’est ouverte dans ce lot.

## Reprise

1. Continuer la matrice TASK-025 route → délégation → permission → service → SQL → audit sur les opérations sensibles non encore couvertes.
2. Réutiliser les tests HTTP/PostgreSQL déjà fusionnés ; ne pas déclarer de vulnérabilité lorsqu’il s’agit seulement d’un manque de couverture.
3. Prioriser rôles, sanctions, pièces privées, paiements et exports.
4. Garder la preuve de restauration PostgreSQL en attente d’une base jetable identifiée et d’une autorisation explicite.

## Garde-fous

EXEC-001 ACTIVE. Un seul agent écrivain sur la tâche. Aucune modification de `main`, aucune fusion par l’agent, aucun déploiement, aucune opération Neon/Render/production, aucun paiement réel et aucune restauration réelle.
