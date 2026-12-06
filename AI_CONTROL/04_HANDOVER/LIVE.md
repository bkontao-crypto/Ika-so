# Relais — 06/12/2026 — TASK-031 / adaptateurs de paiement

- PR #194 (TASK-027 pièces Agence) : CI réussie sur le HEAD final `3b0fe7603e1229b00df170a8e83a98b4af0019e0` ; PR ouverte en brouillon, non fusionnée.
- Le contrôle sanctions est déjà couvert par test HTTP ; ne pas refaire ce lot.
- Risque retenu : audit P0-14 signale l'absence de tests dédiés checkout CinetPay/PayDunya.
- Branche active : `test/task-031-payment-adapters-fake-network-2026-12-06`, créée depuis `main` au commit `2579b9822dd3c25ea9f980b71ad18f31e6ebb57e`.
- Test ajouté : `test/payment-provider-adapters.test.js` (commit `a0f2b8bd461644f81137554e6390fe324c3297ba`).
- Couverture : requêtes de création, données envoyées, vérification API après notification, hash invalide, pending, succès, échec, réponses incomplètes et rejet avant appel réseau.
- CI du nouveau lot : à contrôler sur le HEAD final ; aucun test local revendiqué.
- Prochaine action : vérifier la CI, corriger toute défaillance, puis ouvrir une PR brouillon.
- Limites : faux réseau uniquement ; aucun secret, paiement réel, appel fournisseur réel, migration, déploiement, production, Render ou Neon.
