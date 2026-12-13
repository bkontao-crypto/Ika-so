# Tâche courante — TASK-050 : publicité V1, soumission et modération

- Date de mise à jour : 13/12/2026.
- Branche de référence et d'intégration : `Nouvelle/Conception_de_sponsoring`.
- Tête de la branche de test vérifiée : `97b638c50bc4a6ece168565774f68e4e0661e71f`.
- `main` reste au commit `f84de2a3586cf42bf82be3774d30e7be8fa7d4bc`.
- PR #265 (SQL), #267 (API) et #268 (interfaces) sont fusionnées dans la branche de test.
- PR #266 reste ouverte vers `main`, non modifiée et non fusionnée.
- État TASK-050 : socle SQL, services/routes et interfaces annonceur/Super Admin intégrés à la branche de test.
- Autorisations : niveau C pour migration additive 135 et tests PostgreSQL isolés ; niveau A pour API/services puis interfaces. Les autorisations sont consignées dans `AI_CONTROL/09_DECISIONS/APPROVALS.md`.
- Aucune autorisation de déploiement, d'opération Neon/Render, de paiement réel, d'activation commerciale ou de fusion vers `main`.

## Livrables intégrés

- Migration additive 135, rollback protégé et test PostgreSQL isolé.
- Workflow serveur de soumission, historique, révision, modération, recours, séparation des modérateurs et escalade après 48 heures.
- Routes annonceur et personnel ; blocage serveur de commande/paiement avant approbation et activation avant paiement confirmé.
- Page annonceur `#/mes-campagnes-publicitaires` : soumission, liste, historique, correction/resoumission et recours.
- File de modération `campaigns` dans Owner Control Center, protégée par la permission `moderation`.
- Navigation, mapping de permission, liste blanche analytique et sitemap mis à jour.

## Validation CI vérifiée après intégration UI

- Run #49134371760 : terminé avec succès.
- Jobs `test`, `docker` et `service-worker` : tous réussis.
- La PR #268 annonce 1179/1179 tests réussis, 0 échec, sur le code UI testé.
- La recette visuelle réelle desktop/mobile n'est pas effectuée ; la CI ne remplace pas cette vérification.

## Limites restantes

- Téléversement direct de fichiers non intégré ; références de médias déjà hébergés ou annonces publiées prises en charge.
- Pas de formulaire de ciblage d'audience dans cette version.
- Vidéo/carrousel, destinations téléphone/WhatsApp et ciblage d'audience restent bloqués avant commande tant que les moteurs de diffusion correspondants ne sont pas intégrés.
- Pas de tarif/budget, fournisseur de paiement, paiement, activation ou diffusion commerciale.
- Ciblage pays/commune, statistiques/clics détaillés, factures/reçus, remboursements et canaux e-mail/push restent à réaliser ou auditer selon le cahier des charges.
- Question 41 sur la prolongation des campagnes toujours indécidée.

## Prochaine étape exacte

Effectuer une recette visuelle desktop/mobile et clair/sombre dans un environnement de préproduction isolé. Aucun URL de préproduction n'est consigné dans le dépôt ; ne pas prétendre qu'un déploiement existe. Si aucun environnement n'est disponible, identifier les prérequis sans le créer ni toucher à Render/Neon.

La promotion vers `main` demeure réservée à une autorisation explicite distincte du propriétaire.
