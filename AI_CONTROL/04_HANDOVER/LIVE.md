# Carte de relais

- Tâche active : TASK-014 étape 4 — API PayDunya, Orange Money Mali ; branche `feature/task-014-etape4-paydunya`.
- Autorisation : « oui » du propriétaire le 2026-12-01 ; niveau C si migration additive ; aucune fusion par l'agent.
- Périmètre : intégration serveur PayDunya PUSH, état durable, idempotence, contrôle de statut ; Wave/Moov restent en manuel.
- Sécurité : `payout_provider` et les retraits restent coupés par défaut ; pas de paiement réel, pas de secrets Git, pas de production/Neon/Render.
- Réalisé sur la branche : migration 111/rollback, adaptateur PayDunya PUSH, routes provider, callback SHA-512, contrôle anti-doublon, actions Owner Center et suivi côté apporteur ; tests simulés ajoutés.
- CI GitHub n°1180 : réussie sur le SHA `5bd7378a85f8f17432b5b0fc6ca65e20509aaa3b` : `npm ci`, `npm run stamp-sw:check`, `npm test` 813/813, 0 échec, 0 ignoré. Tests locaux non exécutés ; recette navigateur non exécutée.

- Dernière réalisation fusionnée : TASK-014 étape 3 (PR n°90, commit `7d3523a`). Réalisation active : étape 4 PayDunya, branche dédiée non fusionnée.
- CI après fusion : workflow GitHub n°1087, SHA `976659d` : `npm ci` réussi, `stamp-sw:check` réussi, `npm test` 796/796, 0 échec, 0 ignoré.
- Recette navigateur : non exécutée ici ; clair/sombre, ordinateur/mobile et état vide à vérifier avant ouverture fonctionnelle.
- Production / Neon / Render : non touchés ; aucune activation, aucun paiement réel.
- Dernière mise à jour (UTC) : 2026-12-01
