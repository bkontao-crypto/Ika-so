# Tâche en cours — TASK-031 / tests des adaptateurs de paiement

- Session : 06/12/2026.
- Statut : EN COURS — tests automatisés des adaptateurs CinetPay et PayDunya avec faux réseau.
- Autorisation : EXEC-001 ACTIVE ; tests réversibles, documentation, branche dédiée, PR brouillon et CI autorisés. Aucune fusion par l'agent, aucun déploiement, aucune opération de production, aucun secret, aucun paiement réel.
- Base vérifiée : `main` au commit `04ed45b4e64864578c766833f53cb1ebf15f0a95` (PR #194 fusionnée par le propriétaire).
- Branche active : `test/task-031-payment-adapters-fake-network-v2-2026-12-06`. L'ancienne branche TASK-031, devenue obsolète après l'avance de main, a été abandonnée sans force-push ; PR #195 fermée comme supersédée.
- Fichiers ajoutés : `test/payment-provider-adapters.test.js`, `AI_CONTROL/03_TASKS/TASK-031_ADAPTATEURS_PAIEMENT.md`, `AI_CONTROL/08_REPORTS/2026-12-06_TASK-031_ADAPTATEURS_PAIEMENT.md`.
- Couverture : création checkout CinetPay/PayDunya, URLs et champs transmis, montant invalide, réponse incomplète, vérification serveur après notification, hash PayDunya, statuts pending/paid/failed, refus avant réseau pour notification invalide.
- CI : à vérifier sur le HEAD final ; aucun test local n'est revendiqué.
- PR #196 ouverte en brouillon : https://github.com/bkontao-crypto/Ika-so/pull/196 ; HEAD actuel avant mise à jour documentaire : `436397acae4815ff5928b7266666cec6d7445514`. CI en cours, résultat non revendiqué.
- Exclusions : aucun vrai endpoint fournisseur appelé ; aucun secret ou compte réel ; aucune transaction réelle ; aucune modification de logique métier, migration, réglage, production, Render ou Neon.
