# Relais IKA SÔ — 17/12/2026 — TASK-052

- PR #327 (logos partenaires) vérifiée fusionnée dans `Nouvelle/Conception_de_sponsoring` ; PR #266 vers `main` reste ouverte et intacte.
- Tâche autorisée : implémenter le paiement publicitaire après approbation en réutilisant le système de paiement existant, sans toucher à `main`.
- Branche dédiée : `feature/task-sponsored-campaign-payment-after-approval-2026-12-17`, basée sur le HEAD d'intégration `344a881741463a1edf5f7459b66fdde22ffe5124`.
- PR #328 ouverte en brouillon vers `Nouvelle/Conception_de_sponsoring` : https://github.com/bkontao-crypto/Ika-so/pull/328.
- HEAD code vérifié : `65ae55c0f4e0e5b1dd817f05831e38e0186bc468` ; run GitHub Actions #5996 en cours au dernier contrôle (Docker et Service Worker réussis, job tests encore en cours).
- Implémenté : endpoint authentifié de commande après décision APPROVED/APPEAL_ACCEPTED ; tarif/durée issus du catalogue serveur ; ordre en attente réutilisé ; UI annonceur pour choix de durée et paiement existant.
- Activation : dans le hook de paiement confirmé, l'activateur recontrôle la dernière approbation, lie la commande, passe la campagne à ACTIVE et fixe les dates de diffusion selon la durée payée.
- Expiration : le service public filtre déjà les campagnes dont `ends_at` est atteint ; l'espace annonceur présente alors l'état effectif ENDED.
- Tests ajoutés : refus de commande avant approbation sur les deux chemins ; acceptation des conditions ; idempotence de commande en attente ; blocage d'une révision pendant paiement ; non-diffusion avant paiement ; activation et diffusion après paiement ; arrêt automatique à l'échéance ; durée de sept jours. Tests historiques mis à jour pour l'activation automatique après approbation.
- Aucun nouveau système de paiement ni migration ; aucun tarif par emplacement n'a été inventé. Les produits sponsoring restent désactivés par défaut.
- Tests locaux non exécutés par l'agent ; CI finale et revue du diff à lire. Recette authentifiée desktop/mobile et validation réelle fournisseur restent à faire.
- Aucun paiement réel, activation de produit, opération Neon/Render/production, déploiement, fusion par l'agent ou changement de `main`.
- Prochaine action : attendre le résultat du run #5996 sur le HEAD PR, corriger si nécessaire, puis demander la revue du propriétaire.
