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
- Socle SQL 135 créé, testé sur PostgreSQL isolé et contrôlé par CI. Étape active suivante : brancher le cycle de revue dans les services/routes, puis l'interface annonceur et la file Super Admin.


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
- PR #265 reste en brouillon vers `Nouvelle/Conception_de_sponsoring`, sans fusion.
- Aucun code de service, route ou interface n'a été modifié dans ce sous-lot. La suite applicative est proposée séparément et attend l'instruction du propriétaire.
