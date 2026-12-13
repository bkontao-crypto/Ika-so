# TASK-050 — Publicité V1 : soumission et modération des campagnes

- Date : 13/12/2026.
- Référence d'intégration : `Nouvelle/Conception_de_sponsoring`.
- Branche de travail : `task/task-050-publicite-soumission-moderation-2026-12-13`.
- PR cible : exclusivement `Nouvelle/Conception_de_sponsoring`.
- Niveau : C pour la migration SQL et les tests PostgreSQL isolés ; niveau A pour les modifications applicatives réversibles ultérieures. Fusion réservée au propriétaire.
- Autorisation : demande explicite du propriétaire de poursuivre à l'étape opérationnelle après arrêt de TASK-025.
- Source métier principale : `IKA_SO_Cahier_des_charges_Publicite_Sponsoring_Version_travail.md`, version du 12/12/2026, décisions 1 à 40.
- Question 41 (prolongation des campagnes) : non décidée, hors blocage de ce lot.

## Objectif

Rendre opérationnel le premier parcours V1 de publicité commerciale : un compte éligible peut préparer et soumettre une campagne, celle-ci passe par la modération avant toute facturation, puis l'annonceur est informé de la décision et peut corriger/soumettre à nouveau ou exercer un recours.

Ce lot ne fusionne pas les trois dispositifs du cahier des charges :
1. publicités sponsorisées commerciales ;
2. annuaire des professionnels vérifiés ;
3. partenaires boostés.

L'annuaire et les partenaires boostés restent hors périmètre de ce premier lot.

## Référence métier à appliquer

Le cahier des charges du 12/12/2026 prévaut pour ce nouveau périmètre sur le flux historique TASK-016 lorsque leurs règles divergent :
- tous les types de comptes peuvent soumettre une campagne, sous réserve des vérifications applicables ;
- formats prévus : image, bannière, vidéo, carrousel et publication sponsorisée ;
- le formulaire couvre annonceur, objectif, format, création, destination, calendrier, emplacements, géographie, audience autorisée et budget ;
- workflow : création/soumission → modération → refus/correction ou approbation → tarif présenté → paiement confirmé → programmation → activation → suivi/clôture ;
- une capture d'écran n'est pas une preuve de paiement ;
- une campagne rejetée n'est pas facturée ;
- les modifications sensibles d'une campagne approuvée repassent en modération.

Ne pas inventer de tarifs, taxes, modèles comptables, prestataire de paiement, délais techniques ou critères juridiques absents des décisions validées.

## Étape d'exécution

1. Relire le code réel des routes, services, modèle SQL, upload, écran client et modération existants ; identifier les réutilisations possibles et les dépendances.
2. Comparer précisément le workflow existant au workflow métier ci-dessus ; produire une liste courte des fichiers et contrats API réellement concernés.
3. Implémenter le premier parcours de soumission/modération en réutilisant les services et composants existants.
4. Garantir côté serveur l'éligibilité, la propriété, les validations de format/destination, les autorisations, l'historique des décisions et l'absence de paiement avant approbation.
5. Fournir à l'annonceur les états, motifs de refus, corrections et possibilité de nouvelle soumission/recours selon les mécanismes existants.
6. Tester les scénarios positifs et négatifs, les rôles, la persistance PostgreSQL isolée, les régressions, puis le rendu desktop/mobile et clair/sombre.
7. Ouvrir une PR brouillon vers `Nouvelle/Conception_de_sponsoring` uniquement ; ne pas fusionner.

## Garde-fous

- Aucun travail sur `main`.
- Aucun déploiement, opération Render/Neon, accès à la production, migration réelle ou changement de configuration.
- Aucun paiement, remboursement, e-mail, SMS ou message réel.
- Produits et fonctions commerciales restent désactivés par défaut.
- Aucune activation commerciale.
- Migration additive 135 autorisée explicitement le 13/12/2026, limitée au schéma de cycle de modération et aux tests PostgreSQL isolés. Aucune migration exécutée en production ; aucun déploiement ni fusion.
- Préserver les campagnes existantes et le boost historique d'annonce ; ne pas confondre les trois dispositifs.
- Ne pas appliquer la décision non prise de la question 41.

## Critères d'acceptation

- Un compte de chaque catégorie prise en charge peut soumettre selon les contrôles applicables ; les refus d'accès sont testés.
- Le contenu soumis n'est jamais diffusé avant modération et paiement confirmé.
- Le tarif et le paiement ne sont jamais déterminés par une valeur client non fiable.
- Les motifs de refus, corrections, nouvelle soumission et recours sont traçables.
- Les modifications sensibles d'une campagne approuvée déclenchent le contrôle prévu.
- Les tests démontrent les parcours HTTP et services sur une base isolée.
- Les contrôles de sécurité, les tests de non-régression et les vérifications visuelles sont documentés.
- La PR cible exclusivement la branche de test ; aucune fusion ni mise en production.

## État initial

- Tâche créée sur une branche temporaire dédiée.
- Autorisation C reçue pour migration 135 et tests PostgreSQL isolés ; validation CI obtenue sur le code du socle. Aucun accès production.
- Socle SQL 135 créé, testé sur PostgreSQL isolé et contrôlé par CI. Le cycle de revue services/routes et les interfaces annonceur/Super Admin ont ensuite été réalisés dans les sous-lots documentés ci-dessous.


## Résultat de validation du socle SQL (13/12/2026)

- PR : #265, brouillon, cible `Nouvelle/Conception_de_sponsoring`.
- Workflow GitHub Actions #5249, commit de code testé `40c911b6de234b83d201c664ecd25d52e2585703`.
- `npm test` : **1171 réussis, 0 échec, 0 ignoré**.
- Test TASK-050 : réussi (test n°115).
- Job `service-worker` : réussi.
- Job `docker` : réussi.
- Les deux commits ultérieurs sur la tête de PR ne modifient que `CURRENT_TASK.md` et `LIVE.md`, sans changement du code SQL ou du test exécuté.

Le socle de base de données est validé par CI ; cela ne valide pas encore le parcours fonctionnel complet, qui reste à intégrer aux services, routes et interfaces.


## Clôture du sous-lot SQL — 13/12/2026

- Migration 135, rollback protégé et test PostgreSQL créés sur la branche de travail.
- Autorisation de niveau C consignée dans `AI_CONTROL/09_DECISIONS/APPROVALS.md`.
- GitHub Actions #5249 : `npm test` **1171/1171 réussis, 0 échec, 0 ignoré** ; test TASK-050 réussi (n°115) ; jobs `service-worker`, `test` PostgreSQL et `docker` réussis.
- Commit de code testé : `40c911b6de234b83d201c664ecd25d52e2585703`. Les commits ultérieurs de la tête PR ne modifient que les documents de suivi.
- PR #265 a été fusionnée dans `Nouvelle/Conception_de_sponsoring` au commit `00a98a1906c0c437d51196ab15e0d29150c07b92`.
- Aucun code de service, route ou interface n'a été modifié dans ce sous-lot. La suite applicative est proposée séparément et attend l'instruction du propriétaire.

## État actualisé — sous-lot applicatif service/API (13/12/2026)

Le propriétaire a autorisé la poursuite après la proposition d'intégrer les services et routes sans nouvelle migration SQL (« ok c'est fait continuons »). Cette autorisation de niveau A est consignée dans `AI_CONTROL/09_DECISIONS/APPROVALS.md`.

### Branche et PR
- Sous-lot SQL : PR #265 fusionnée dans `Nouvelle/Conception_de_sponsoring`, commit `00a98a1906c0c437d51196ab15e0d29150c07b92`.
- Sous-lot applicatif : branche `task/task-050-publicite-workflow-api-2026-12-13` ; PR #267 fusionnée dans `Nouvelle/Conception_de_sponsoring` au commit `de849125f45c70f1ef12c3566a8726740ace30aa`.
- PR #266 reste ouverte pour la promotion de la branche de test vers `main` ; elle n'a pas été modifiée.
- Aucune fusion vers `main`.

### Implémentation
- Service `server/services/campaign-moderation.js` : soumission, consultation/historique, révisions après corrections ou approbation, recours, file de revue, prise en charge, décisions motivées, séparation du modérateur d'appel et escalade des recours échus.
- Routes annonceur : `GET/POST /me/sponsored-campaigns`, `GET /me/sponsored-campaigns/:id/history`, `POST /me/sponsored-campaigns/:id/resubmit`, `POST /me/sponsored-campaign-cases/:caseId/appeal`.
- Routes personnel : `GET /staff/sponsored-campaigns`, `POST /staff/sponsored-campaign-cases/:caseId/review`, `POST /staff/sponsored-campaign-cases/:caseId/decision`, `POST /staff/sponsored-campaign-cases/:caseId/appeal/decision`.
- Service enregistré dans `server/services/index.js` ; routes dans `server/routes/index.js`.
- Le paiement est bloqué côté serveur avant approbation ; l'activation exige une approbation et un paiement confirmé. Les anciennes campagnes sans dossier de workflow conservent leur comportement historique.
- Une campagne gérée par le workflow ne peut pas être modifiée via l'ancien service d'administration ; une révision soumise repasse par la modération. Si elle est déjà active et payée, elle est mise en pause pendant la nouvelle revue.
- Un scheduler dans `server/index.js` traite les recours dont l'échéance calculée à 48 heures est dépassée.
- Les tests unitaires, la suite PostgreSQL isolée et les contrôles de routes personnel couvrent le nouveau parcours.

### Contrôles et limites non masquées
- Tous les types de comptes peuvent soumettre ; un compte actif et un numéro de téléphone vérifié sont requis. L'approbation d'une demande « Devenir annonceur » n'est pas exigée.
- Les prix/budgets envoyés par le client sont rejetés ; aucun tarif, produit ou prestataire de paiement n'a été modifié.
- Vidéo/carrousel, destinations téléphone/WhatsApp et ciblages d'audience sont stockés dans le dossier de soumission mais bloqués avant commande tant que le moteur de diffusion correspondant n'est pas intégré.
- Les champs géographiques réutilisés couvrent placement, ville, quartier et catégorie ; pays/commune et budget restent à intégrer.
- L'interface annonceur, la file visuelle Super Admin, les statistiques/clics détaillés, les notifications e-mail/push et la recette visuelle desktop/mobile ne sont pas réalisés dans ce sous-lot.
- Aucune nouvelle migration SQL, aucune opération Neon/Render/production, aucun déploiement, aucun paiement réel et aucune activation commerciale.

### Validation CI
- Première CI verte avant les derniers renforcements : run #49129309941, SHA `583fe80b7fd42f67ea25595a91b912ff1f2876e7`, 1177 tests réussis, 0 échec ; jobs test, Docker et Service Worker réussis.
- Les changements ultérieurs (révision, escalade réelle, téléphone vérifié, garde de ciblage) sont couverts par le run #49130156263 sur SHA `42aff29e1b3570639075bf5e358a385310e70dbd` : 1177/1177, 0 échec ; jobs test, Docker et Service Worker réussis.
- La PR #267 a ensuite été fusionnée dans la branche de test au commit `de849125f45c70f1ef12c3566a8726740ace30aa`. La CI du sous-lot API a réussi sur le SHA de code `42aff29e1b3570639075bf5e358a385310e70dbd` (1177/1177 tests).


## Sous-lot interfaces annonceur et Super Admin — 13/12/2026

Le propriétaire a explicitement autorisé au niveau A la construction des interfaces annonceur et Super Admin, sans nouvelle migration SQL (« Oui vous etes autorsé »). La branche dédiée est `task/task-050-publicite-ui-2026-12-13`, créée depuis la tête de la branche de test `de849125f45c70f1ef12c3566a8726740ace30aa` après vérification de la PR #267 déjà fusionnée. La PR #266 de promotion vers `main` reste ouverte et non modifiée.

Le périmètre du sous-lot est limité aux interfaces, à la navigation, au raccordement des API existantes, aux tests et à la documentation. Aucun nouveau endpoint ni migration SQL, tarif, commande, paiement, activation commerciale ou déploiement n'est autorisé.


### Réalisation du sous-lot interfaces — PR #268

Le sous-lot UI autorisé par le propriétaire a été implémenté sur `task/task-050-publicite-ui-2026-12-13`. La PR #268 est ouverte en brouillon vers `Nouvelle/Conception_de_sponsoring` et reste non fusionnée.

- Espace annonceur : `#/mes-campagnes-publicitaires`, accessible depuis le menu du profil ; soumission, suivi des statuts, historique, correction/resoumission et recours.
- Les annonces publiées du compte peuvent être liées à une campagne ; sinon, un chemin média déjà hébergé peut être fourni. Jusqu'à dix références de visuels complémentaires sont acceptées. Le téléversement direct de fichiers n'est pas intégré à ce sous-lot.
- File de modération `campaigns` dans le Owner Control Center : filtre, prise en revue initiale, décision motivée, attribution du recours à un autre modérateur et décision sur recours.
- Permission `moderation` raccordée au mapping des écrans côté serveur et client ; liste blanche analytique et sitemap mis à jour.
- Les valeurs brutes du ciblage d'audience ne sont pas exposées dans la file de modération. Aucun formulaire de ciblage d'audience n'est proposé dans cette version.
- Aucun nouvel endpoint, aucune migration SQL, aucun tarif/budget, paiement, activation commerciale ou diffusion ajoutés.

### Validation UI
- SHA de code testé : `e54dd9117df529f1b601c14aa1f1d7a84ba16927`.
- Run #49133948843 : 1179/1179 tests réussis, 0 échec ; jobs `test`, `docker` et `service-worker` réussis.
- La recette visuelle desktop/mobile reste à effectuer ; la PR #268 demeure en brouillon. PR #266 vers `main` inchangée et hors intervention.
