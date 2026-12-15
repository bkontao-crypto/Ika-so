# Relais IKA SÔ — 15/12/2026 — TASK-025

- Dépôt : `bkontao-crypto/Ika-so`.
- Branche d’intégration : `Nouvelle/Conception_de_sponsoring`, HEAD `cab2fb46c96e89d13854b3f3da51e57a725b273c`.
- Dernière livraison : PR #309 fusionnée par le propriétaire ; CI pull_request #49484714873 réussie sur tests PostgreSQL, Docker et Service Worker.
- Portée livrée par #306 : parcours HTTP autorisé des routes de configuration MFA du personnel par un SUPERADMIN avec session MFA vérifiée, lecture des paramètres, transitions autorisées et contrôle `Cache-Control: no-store`.
- Portée antérieure de #304 : atomicité mutation/audit des cinq opérations du programme d’apporteurs ; notifications après commit.
- Limite de preuve de #304 : les nouveaux tests d’atomicité simulent le rollback ; aucun rollback PostgreSQL spécifique n’est démontré par ces tests.
- Revue ciblée : `ownerDelegations.gate` et `canAccess` limitent tous deux le MODERATOR au module `moderation` ; le test `owner-delegations-moderator.test.js` vérifie le refus de `trust` et `payments`. Aucun défaut n’est établi sur ce point.
- PR #309 fusionnée : tests HTTP des exports d'activité CSV/PDF, contrôles de rôles, délégation `activity`, permission `audit.read`, limitation et en-têtes `no-store`.

## Reprise

1. Continuer la matrice TASK-025 sur les accès aux pièces privées et les décisions de sanctions, en ciblant les scénarios HTTP non déjà couverts.
2. Distinguer strictement manque de couverture et vulnérabilité confirmée.
3. Réutiliser les tests HTTP/PostgreSQL déjà fusionnés.
4. Garder la preuve de restauration PostgreSQL en attente d’une base jetable identifiée et d’une autorisation explicite.

## Garde-fous

EXEC-001 ACTIVE. Un seul agent écrivain sur la tâche. Aucune modification de `main`, aucune fusion par l’agent, aucun déploiement, aucune opération Neon/Render/production, aucun paiement réel et aucune restauration réelle.
