# Tâche courante — TASK-050 : publicité V1, soumission et modération

- Date : 13/12/2026.
- Branche de référence : `Nouvelle/Conception_de_sponsoring`.
- Branche de travail active : `task/task-050-publicite-ui-2026-12-13`.
- PR #265 : sous-lot SQL fusionné dans la branche de test au commit `00a98a1906c0c437d51196ab15e0d29150c07b92`.
- PR applicative/API #267 : fusionnée dans `Nouvelle/Conception_de_sponsoring` au commit `de849125f45c70f1ef12c3566a8726740ace30aa`.
- PR #266 : PR de promotion de la branche de test vers `main`, ouverte ; ne pas fusionner sans validation explicite du propriétaire.
- Statut : interfaces annonceur et Super Admin implémentées sur une branche dédiée ; PR #268 ouverte en brouillon vers la branche de test ; CI du code verte.
- Autorisation C : migration additive 135 et tests PostgreSQL isolés.
- Autorisation A : services/routes, révisions, recours, garde-fous de commande/paiement, scheduler, tests et PR #267 ; accord « ok c'est fait continuons », consigné dans `AI_CONTROL/09_DECISIONS/APPROVALS.md`.
- Autorisation A du 13/12/2026 : interfaces annonceur et Super Admin, navigation, tests et documentation, sans nouvelle migration SQL ; formulation du propriétaire : « Oui vous etes autorsé ».

## Socle SQL livré
- Migration 135 additive pour les dossiers de modération versionnés des campagnes SPONSORED.
- Délai cible du recours calculé par PostgreSQL à 48 heures ; séparation du modérateur initial et du modérateur de recours.
- Journal d'événements append-only ; rollback transactionnel protégé.
- Aucun changement de données existantes ; aucune migration sur Neon ou production.

## Intégration service/API réalisée
- `server/services/campaign-moderation.js` : soumission, liste et historique annonceur, nouvelle révision, recours, file de modération, prise en revue, décisions motivées, séparation des modérateurs et escalade des recours échus.
- `server/services/index.js` : enregistrement du service.
- `server/routes/index.js` : routes annonceur et personnel protégées par authentification, permissions et limitation de fréquence.
- `server/services/economy-activators.js` : une campagne gérée par le nouveau workflow ne peut être commandée/payée qu'après approbation.
- `server/services/stats.js` : activation seulement après approbation et paiement confirmé ; les campagnes gérées par le workflow ne peuvent plus être modifiées par l'ancien parcours d'administration.
- `server/index.js` : tâche périodique d'escalade des recours échus après le délai cible de 48 heures.

## Contrats API ajoutés
- Annonceur : `GET/POST /me/sponsored-campaigns`, `GET /me/sponsored-campaigns/:id/history`, `POST /me/sponsored-campaigns/:id/resubmit`, `POST /me/sponsored-campaign-cases/:caseId/appeal`.
- Personnel : `GET /staff/sponsored-campaigns`, `POST /staff/sponsored-campaign-cases/:caseId/review`, `POST /staff/sponsored-campaign-cases/:caseId/decision`, `POST /staff/sponsored-campaign-cases/:caseId/appeal/decision`.

## Garde-fous et limites restantes
- Tous les types de comptes peuvent soumettre ; le compte doit être actif et le numéro de téléphone vérifié. Aucune approbation préalable de la demande « Devenir annonceur » n'est exigée.
- Les prix et budgets envoyés par le client sont refusés ; aucun tarif ou produit commercial n'a été créé/activé.
- Les formats vidéo/carrousel, destinations téléphone/WhatsApp et ciblages d'audience sont enregistrables pour modération, mais bloqués avant commande tant que le moteur de diffusion correspondant n'est pas intégré.
- Les emplacements utilisent les champs existants (placement, ville, quartier, catégorie) ; le ciblage pays/commune et le budget restent à intégrer.
- L'interface annonceur, la file visuelle Super Admin, les statistiques/clics détaillés et la recette visuelle desktop/mobile ne sont pas inclus dans ce sous-lot API.

## Tests et preuves
- Première CI verte sur SHA `583fe80b7fd42f67ea25595a91b912ff1f2876e7` : 1177/1177 tests, 0 échec ; jobs `test`, `docker`, `service-worker` réussis.
- Des changements de révision, d'escalade, de vérification du téléphone et de garde de ciblage ont suivi ; la CI sur la tête actuelle doit être vérifiée avant de déclarer le sous-lot validé.
- Dernière tête de code avant ces mises à jour de suivi : `42aff29e1b3570639075bf5e358a385310e70dbd` (des commits supplémentaires de code ont suivi).
- Aucun déploiement, aucune opération de production, aucun paiement réel, aucune activation commerciale, aucune fusion vers `main`.

## Prochaine action
Faire la recette visuelle desktop/mobile et la revue propriétaire de la PR #268. La PR reste en brouillon ; aucune fusion ni déploiement sans autorisation distincte.


## Sous-lot interfaces annonceur et Super Admin — implémentation terminée, revue en attente

- Branche dédiée créée depuis la tête vérifiée de la branche de test : `task/task-050-publicite-ui-2026-12-13` (base `de849125f45c70f1ef12c3566a8726740ace30aa`).
- Interface annonceur : soumission, liste, historique, corrections/révisions et recours, avec les API existantes.
- Interface Super Admin/modération : file de revue dans le Owner Control Center, protégée par le module `moderation` et les routes `/staff/sponsored-campaigns`.
- Aucun endpoint supplémentaire ni migration SQL prévu dans ce sous-lot ; aucune tarification, commande, activation, paiement ou diffusion commerciale ajoutée.
- PR #266 reste ouverte vers `main` et hors intervention ; aucune fusion ni déploiement autorisé.

### Livrable UI
- Page `#/mes-campagnes-publicitaires` accessible depuis le menu du profil : soumission, liste, historique, corrections/révisions et recours.
- Sélection d'une annonce publiée ou références de médias déjà hébergés ; jusqu'à 10 chemins de visuels complémentaires. Le téléversement direct de fichiers n'est pas intégré.
- File `campaigns` dans le Owner Control Center : filtre, prise en revue initiale, décision motivée, prise en charge distincte et décision sur recours ; les valeurs brutes du ciblage ne sont pas affichées dans la file.
- Navigation et permission `moderation` raccordées côté client et serveur ; liste blanche analytique et sitemap mis à jour.
- Aucun nouvel endpoint, aucune migration SQL, aucun budget/tarif, paiement, activation ou diffusion commerciale.

### CI du code UI
- SHA testé : `e54dd9117df529f1b601c14aa1f1d7a84ba16927`.
- Run #49133948843 : 1179/1179 tests réussis, 0 échec ; jobs `test`, `docker` et `service-worker` réussis.
- Recette visuelle desktop/mobile non effectuée ; PR #268 reste en brouillon.
