# Tâche en cours — TASK-031 / tests des adaptateurs de paiement

- Session : 06/12/2026.
- Statut : EN COURS — tests automatisés des adaptateurs CinetPay et PayDunya avec faux réseau.
- Autorisation : EXEC-001 ACTIVE ; tests réversibles, documentation, branche dédiée, PR brouillon et CI autorisés. Aucune fusion par l'agent, aucun déploiement, aucune opération de production, aucun secret, aucun paiement réel.
- Base vérifiée : `main` au commit `2579b9822dd3c25ea9f980b71ad18f31e6ebb57e`.
- Branche dédiée : `test/task-031-payment-adapters-fake-network-2026-12-06`.
- Commit initial du test : `a0f2b8bd461644f81137554e6390fe324c3297ba`.
- Fichier ajouté : `test/payment-provider-adapters.test.js`.
- Couverture : création checkout CinetPay/PayDunya, URLs et champs transmis, montant invalide, réponse incomplète, vérification serveur après notification, hash PayDunya, statuts pending/paid/failed, refus avant réseau pour notification invalide.
- CI : à vérifier sur le HEAD final ; aucun test local n'est revendiqué.
- PR #194 reste séparée, ouverte en brouillon et CI réussie sur son HEAD final `3b0fe7603e1229b00df170a8e83a98b4af0019e0`. Ne pas fusionner.
- Rapport : `AI_CONTROL/08_REPORTS/2026-12-06_TASK-031_ADAPTATEURS_PAIEMENT.md`.
- Fiche : `AI_CONTROL/03_TASKS/TASK-031_ADAPTATEURS_PAIEMENT.md`.
- Exclusions : aucun vrai endpoint fournisseur appelé ; aucun secret ou compte réel ; aucune transaction réelle ; aucune modification de logique métier, migration, réglage, production, Render ou Neon.
