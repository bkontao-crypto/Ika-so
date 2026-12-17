# Tâche courante — TASK-052 : paiement publicitaire après approbation

- Date : 17/12/2026.
- Dépôt : `bkontao-crypto/Ika-so`.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, base vérifiée `344a881741463a1edf5f7459b66fdde22ffe5124`.
- Branche de travail : `feature/task-sponsored-campaign-payment-after-approval-2026-12-17`.
- PR #266 reste ouverte vers `main`, intacte ; aucune modification de `main`.
- Autorisation : accord explicite du propriétaire le 17/12/2026 ; niveau A ; fusion réservée au propriétaire. Détail dans `AI_CONTROL/09_DECISIONS/APPROVALS.md`.
- Objectif : approbation de modération → choix d'une durée et prix issu du catalogue serveur → commande commerciale existante → paiement existant → confirmation serveur → activation automatique → fin de diffusion à l'échéance.
- Réutilisation : `ika_commercial_orders`, catalogue `SPONSOR_CAMPAIGN_*`, `orders.createOrder/pay`, webhook et activateur `SPONSORED`. Aucun système de paiement parallèle.
- Modifications en cours : commande protégée par l'approbation la plus récente ; acceptation explicite des conditions ; affichage du tarif et paiement depuis l'espace annonceur ; ancien écran Formules redirigé vers la modération ; ancien endpoint de commande bloqué avant approbation ; activation ACTIVE et dates contractuelles uniquement dans le hook de paiement confirmé.
- Migration : aucune prévue ; le schéma de commande et de modération existant suffit.
- Exclusions : aucune activation des produits, paiement réel, migration réelle, opération Neon/Render/production, déploiement ou fusion par l'agent.
- Tests : test PostgreSQL de parcours ajouté ; résultat CI final à vérifier sur le HEAD final.
- PR #328 ouverte en brouillon vers `Nouvelle/Conception_de_sponsoring` : https://github.com/bkontao-crypto/Ika-so/pull/328. HEAD actuellement vérifié : `e34bccc4230beb7932417d05e12c1cd2949f964c` ; run CI #5991 en cours (Docker et Service Worker réussis, tests intégration PostgreSQL en cours). Prochaine action : lire le résultat final des tests CI #5991, corriger tout échec éventuel, puis demander la revue du propriétaire.