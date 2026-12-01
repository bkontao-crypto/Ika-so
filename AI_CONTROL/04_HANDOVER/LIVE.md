# Carte de relais

- Tâche active : TASK-014 étape 4 — API PayDunya, Orange Money Mali ; branche `feature/task-014-etape4-paydunya`.
- Autorisation : « oui » du propriétaire le 2026-12-01 ; niveau C si migration additive ; aucune fusion par l'agent.
- Périmètre : intégration serveur PayDunya PUSH, état durable, idempotence, contrôle de statut ; Wave/Moov restent en manuel.
- Sécurité : `payout_provider` et les retraits restent coupés par défaut ; pas de paiement réel, pas de secrets Git, pas de production/Neon/Render.
- Tests locaux et navigateur : non exécutés par cette session ; ne pas les déclarer réussis.

- Dernière réalisation : TASK-014 étape 3 (écrans des retraits), PR n°90 fusionnée dans `main` le 2026-12-01 ; commit de fusion `7d3523a`.
- Livré : écran Owner Center « Retraits », bloc apporteur « Mes retraits », formats, branchements et tests ; aucun fichier serveur ni migration.
- CI après fusion : workflow GitHub n°1087, SHA `976659d` : `npm ci` réussi, `stamp-sw:check` réussi, `npm test` 796/796, 0 échec, 0 ignoré.
- Recette navigateur : non exécutée ici ; clair/sombre, ordinateur/mobile et état vide à vérifier avant ouverture fonctionnelle.
- Production / Neon / Render : non touchés ; aucune activation, aucun paiement réel.
- Dernière mise à jour (UTC) : 2026-12-01
