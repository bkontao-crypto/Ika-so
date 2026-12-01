# Carte de relais

- Tâche : clôture documentaire après TASK-014 étape 4.
- Statut : PR documentaire n°93 en revue ; branche `docs/task-014-cloture`.
- Fusion confirmée : PR n°92, commit `496fa62a5bbc87afcc34cba0605f3f83a59833ee`, 2026-12-01 à 05:43 UTC.
- CI finale avant fusion : workflow n°1191, `npm ci`, `stamp-sw:check`, `npm test` 813/813, 0 échec, 0 ignoré.
- Périmètre livré : PayDunya PUSH pour Orange Money Mali en XOF ; Wave/Moov restent manuels ; migration additive 111 ; callback authentifié, contrôle serveur du statut, idempotence et UI.
- Sécurité : `payouts`, `payout_manual` et `payout_provider` restent coupés par défaut. Aucun secret, appel PayDunya, paiement réel, déploiement ou changement Neon/Render/production.
- Limites : recette navigateur non effectuée ; environnement de test PayDunya PUSH v2 non confirmé ; le fournisseur n'est pas déclaré opérationnel.
- Prochaine action : propriétaire examine et fusionne la PR documentaire n°93 ; ensuite recette navigateur et clarification PayDunya avant toute préparation opérationnelle.
