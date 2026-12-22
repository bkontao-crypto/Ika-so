## État consolidé — 22/12/2026

- PR #328 fusionnée ; CI run #6001 réussie.
- Le parcours exige l'approbation avant commande et la confirmation serveur du paiement avant activation.
- Paiement réel et recette fournisseur non confirmés ; aucune activation commerciale réelle ni validation de production revendiquée.

## État consolidé — 22/12/2026

- PR #328 fusionnée ; CI run #6001 réussie.
- Le parcours exige l'approbation avant commande et la confirmation serveur du paiement avant activation.
- Paiement réel et recette fournisseur non confirmés ; aucune activation commerciale réelle ni validation de production revendiquée.

# TASK-052 — Paiement publicitaire après approbation

## Objectif
Respecter le parcours demandé par le propriétaire : soumission d'une campagne, examen et décision du Superadmin, choix d'une durée et d'un tarif après approbation, paiement via le système existant, activation automatique après confirmation serveur et arrêt de diffusion à l'échéance.

## Parcours cible
1. L'annonceur soumet sa campagne via le service de modération TASK-050. Aucun prix ni paiement n'est demandé à la soumission.
2. Le modérateur approuve ou refuse. Un refus conserve les motifs et recours existants.
3. Seules les décisions les plus récentes `APPROVED` ou `APPEAL_ACCEPTED` permettent de commander.
4. L'annonceur choisit une durée parmi les produits de sponsoring actifs. Les montants, devise, conditions et durée viennent du catalogue serveur ; le navigateur ne fixe aucun prix.
5. La commande est créée avec `orders.createOrder`, ciblée sur la campagne.
6. Le paiement passe par `orders.pay`, le fournisseur déjà configuré et son webhook signé. Aucun paiement déclaré confirmé sur la seule réponse du navigateur.
7. Dans la transaction du paiement confirmé, l'activateur recontrôle l'approbation la plus récente, rattache la commande, fixe `starts_at` et `ends_at`, et passe la campagne à `ACTIVE`.
8. La diffusion publique s'arrête automatiquement dès que `ends_at` est atteint, car le service de diffusion exclut les campagnes hors période.

## Règles de sécurité et d'intégrité
- Une campagne non approuvée ne peut pas créer de commande.
- Une révision ultérieure non approuvée bloque une nouvelle commande et bloque aussi l'activation lors du webhook.
- Le montant est copié du catalogue par le moteur de commandes ; la commande conserve sa photographie tarifaire.
- Les webhooks rejoués restent protégés par l'idempotence du moteur de paiement/commande.
- Le statut `ACTIVE` et les dates payées ne sont écrits qu'après confirmation serveur.
- Les produits de sponsoring restent inactifs par défaut ; cette tâche ne les active pas.
- Une durée non disponible dans le catalogue n'est pas proposée.
- Les conditions commerciales versionnées doivent être explicitement acceptées avant la création de commande.
- L'ancien écran Formules ne propose plus de création/commande directe de campagne ; l'ancien endpoint de commande refuse toute campagne sans approbation.
- Les campagnes payées ne sont pas rendues publiques avant la confirmation du paiement.

## Intégration technique
- `campaign-moderation.js` : liste le dernier ordre lié et crée une commande seulement après approbation.
- `routes/index.js` : endpoint authentifié de création de commande.
- `services/index.js` : injection du service de commandes existant.
- `economy-activators.js` : activation de la campagne dans le hook de paiement confirmé.
- `public/js/pages/campaigns.js` : choix de durée, prix catalogue, acceptation des conditions, règlement et état de diffusion dans l'espace annonceur.
- `agency-subscriptions.js` et `formules.js` : blocage de l'ancien endpoint de commande avant approbation et redirection de l'ancien écran vers le parcours modéré.
- Aucun schéma ou migration supplémentaire n'est prévu ; la relation cible de commande existante et la migration 135 de modération sont réutilisées.

## Tests et preuves
- Test PostgreSQL ajouté pour refuser la commande avant approbation.
- Test PostgreSQL ajouté pour créer la commande après approbation et vérifier l'activation et la durée à partir du hook d'activation.
- CI du HEAD final à contrôler : tests, Docker et Service Worker.
- Les tests CI ne remplacent pas la recette authentifiée desktop/mobile et la validation réelle des fournisseurs.

## Limites et exclusions
- Les prix utilisent les montants configurés dans les produits `SPONSOR_CAMPAIGN_3D/7D/15D/30D`. Le modèle actuel ne définit pas de coefficient tarifaire par emplacement ; aucun multiplicateur n'est inventé.
- Si aucun produit n'est activé, l'annonceur voit que les tarifs ne sont pas encore ouverts ; aucune commande n'est créée.
- Les commandes historiques déjà créées restent dans le circuit de paiement existant ; les nouvelles commandes via l'ancien endpoint sont bloquées tant qu'une approbation TASK-050 n'existe pas.
- Aucun paiement réel, aucune activation commerciale, aucune opération Neon/Render/production, aucun déploiement, aucune fusion par l'agent et aucun changement de `main`.
- La PR cible uniquement `Nouvelle/Conception_de_sponsoring`.

## Complément — prolongation manuelle (question 41, TASK-053)

La prolongation après échéance n'était pas comprise dans le périmètre initial de TASK-052. Elle est désormais décidée comme une action manuelle de l'annonceur : nouvelle durée du catalogue, nouvelle commande et nouveau paiement ; aucune reconduction automatique. Voir `AI_CONTROL/03_TASKS/TASK-053_PROLONGATION_MANUELLE_PUBLICITE.md`.
