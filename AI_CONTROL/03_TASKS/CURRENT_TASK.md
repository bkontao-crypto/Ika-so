# Tâche courante — TASK-050 : publicité V1, soumission et modération

- Date : 13/12/2026.
- Branche de référence : `Nouvelle/Conception_de_sponsoring`.
- Branche de travail : `task/task-050-publicite-workflow-api-2026-12-13`.
- PR #265 : sous-lot SQL fusionné dans la branche de test au commit `00a98a1906c0c437d51196ab15e0d29150c07b92`.
- PR applicative : #267 ouverte en brouillon vers `Nouvelle/Conception_de_sponsoring` ; non fusionnée.
- PR #266 : PR de promotion de la branche de test vers `main`, ouverte ; ne pas fusionner sans validation explicite du propriétaire.
- Statut : sous-lot SQL terminé ; sous-lot service/API implémenté, CI finale en cours.
- Autorisation C : migration additive 135 et tests PostgreSQL isolés.
- Autorisation A : services/routes, révisions, recours, garde-fous de commande/paiement, scheduler, tests et PR brouillon ; accord du propriétaire « ok c'est fait continuons », consigné dans `AI_CONTROL/09_DECISIONS/APPROVALS.md`.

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
Vérifier la CI sur la tête de PR #267, corriger tout échec, puis laisser le propriétaire examiner la PR. La fusion vers la branche de test reste soumise à validation ; la fusion vers `main` reste réservée au propriétaire.
