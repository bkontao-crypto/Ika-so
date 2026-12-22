## État consolidé — 22/12/2026

- PR #332 fusionnée ; CI run #6072 réussie.
- Prolongation manuelle uniquement après échéance, par nouvelle commande et nouveau paiement ; aucune reconduction automatique.
- Recette annonceur desktop/mobile et paiement fournisseur non confirmés.
- Aucun paiement réel ou déploiement revendiqué.

## État consolidé — 22/12/2026

- PR #332 fusionnée ; CI run #6072 réussie.
- Prolongation manuelle uniquement après échéance, par nouvelle commande et nouveau paiement ; aucune reconduction automatique.
- Recette annonceur desktop/mobile et paiement fournisseur non confirmés.
- Aucun paiement réel ou déploiement revendiqué.

# TASK-053 — Prolongation manuelle des campagnes publicitaires arrivées à échéance

- Date : 19/12/2026.
- Dépôt : `bkontao-crypto/Ika-so`.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, HEAD de base vérifié `2ee07a282ee36f74da2c4b8d5a2ea759b3ba098a`.
- Branche de travail : `feat/task-053-manual-campaign-renewal-2026-12-19`.
- Autorisation : le propriétaire a validé l'option A de la question 41 (« prolongation manuelle ») et demandé de continuer. Niveau A ; correction, tests, documentation, PR vers la branche de test et suivi CI autorisés ; fusion réservée au propriétaire.

## Décision métier — question 41

Une campagne arrivée à échéance peut être prolongée uniquement à l'initiative de l'annonceur. Aucun renouvellement automatique, prélèvement programmé ou prolongation gratuite n'est autorisé.

## Parcours cible

1. À l'échéance, la campagne cesse d'être diffusée, sans qu'une tâche de renouvellement automatique soit exécutée.
2. Depuis « Mes campagnes publicitaires », l'annonceur voit que la campagne est expirée et peut demander une nouvelle période.
3. Le parcours est disponible uniquement si la dernière décision de modération est toujours `APPROVED` ou `APPEAL_ACCEPTED`.
4. L'annonceur choisit une durée parmi les produits de sponsoring actifs ; le montant, la devise et les conditions proviennent du catalogue serveur.
5. Le serveur refuse une prolongation avant l'expiration effective de la période payée.
6. Une nouvelle commande commerciale est créée pour la campagne existante. Une commande en attente est réutilisée ; l'historique des commandes antérieures est conservé.
7. Le paiement est effectué par le circuit existant. La campagne ne reprend pas à la création de la commande ni à la réponse du navigateur.
8. Après confirmation serveur du paiement, l'activateur recontrôle la dernière approbation et l'échéance, rattache la nouvelle commande et fixe une nouvelle période à partir de l'instant de confirmation.
9. La campagne redevient `ACTIVE` uniquement après cette activation. Elle cesse à nouveau d'être diffusée dès que sa nouvelle date de fin est atteinte.

## Garde-fous

- Interdire toute commande de prolongation avant l'échéance.
- Interdire la commande et l'activation si la dernière révision de modération n'est plus approuvée.
- Ne pas réactiver une campagne à la seule création d'une commande ou sur une preuve fournie par le navigateur.
- Une commande antérieure ne doit pas pouvoir désactiver une prolongation plus récente lors d'un remboursement ou d'un événement tardif.
- Ne pas réutiliser une ancienne commande payée comme preuve du paiement de la nouvelle période.
- Aucun renouvellement automatique, aucune tâche planifiée et aucun prélèvement automatique.
- Aucun nouveau prix, multiplicateur, produit, fournisseur ou moyen de paiement n'est inventé.
- Une modification du contenu ou du ciblage reste soumise au parcours de nouvelle modération existant.

## Intégration technique

- `server/services/campaign-moderation.js` : expose l'éligibilité de renouvellement et crée une nouvelle commande uniquement après expiration.
- `server/services/economy-activators.js` : autorise une campagne déjà commandée seulement si sa période est échue ; recontrôle la condition dans l'UPDATE atomique de confirmation.
- `public/js/pages/campaigns.js` : affiche l'action de prolongation manuelle dans l'espace annonceur et réutilise le catalogue existant.
- `test/campaign-moderation-pg.test.js` : couvre le refus avant échéance, le blocage si la modération n'est plus approuvée, la création d'une nouvelle commande et l'activation après paiement.
- `test/campaign-moderation-ui.test.js` : vérifie la présence de l'action dans l'interface.
- Aucun schéma, migration ou nouveau service de paiement n'est requis.

## Validation et limites

- Tests locaux : non exécutés dans cet environnement ; la validation CI de la PR est requise.
- Recette authentifiée desktop/mobile : non exécutée ; à effectuer dans la préproduction indépendante lorsqu'elle sera disponible.
- Produits de sponsoring : restent soumis à leur état d'activation actuel ; aucun produit n'est activé par cette tâche.
- Aucun paiement réel, aucune opération Neon/Render/production, aucun déploiement, aucune fusion par l'agent et aucune modification de `main`.
- La PR doit cibler exclusivement `Nouvelle/Conception_de_sponsoring`.
