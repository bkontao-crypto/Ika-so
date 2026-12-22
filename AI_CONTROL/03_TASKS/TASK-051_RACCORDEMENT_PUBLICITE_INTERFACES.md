## État consolidé — 22/12/2026

Cette mise à jour remplace les mentions de recette « à exécuter » comme statut de livraison de code, sans prétendre que la recette utilisateur est terminée.

- PR #271 est fusionnée dans `Nouvelle/Conception_de_sponsoring`.
- CI run #5406 : tests 1 187/1 187, Docker et Service Worker réussis selon le suivi de la PR.
- Le raccordement applicatif est intégré ; les essais authentifiés desktop/mobile et la validation visuelle du propriétaire restent à effectuer.
- Aucun déploiement ou validation de production n'est déclaré.

# TASK-051 — Raccordement des campagnes aux interfaces et accès professionnels

- Date : 13/12/2026.
- Branche de référence : `Nouvelle/Conception_de_sponsoring`.
- Branche de travail : `feat/task-051-campaign-placement-access-responsive-2026-12-13`.
- Niveau : A — code réversible, tests, documentation et PR ; fusion réservée au propriétaire.
- Autorisation : demande explicite du propriétaire de raccorder les campagnes aux interfaces manquantes, compléter les accès annonceurs/professionnels et effectuer des essais sur ordinateur et téléphone (voir `AI_CONTROL/09_DECISIONS/APPROVALS.md`).

## Périmètre
- Réutiliser l'API publique `/campaigns/sponsored` et l'emplacement existant `RECOMMENDATIONS` pour les pages Découvrir, Annonceurs et Partenaires.
- Afficher des campagnes adaptées à la catégorie sur les fiches de biens, sans masquer les informations immobilières.
- Ajouter la diffusion dans la page Carte sans recouvrir les marqueurs.
- Ajouter un accès à l'espace commun `#/mes-campagnes-publicitaires` depuis l'espace agence ; conserver le lien déjà présent dans le profil personnel.
- Garder distincts les campagnes commerciales SPONSORED, les annonces mises à la une et les partenaires boostés.
- Préserver les filtres de diffusion, la rotation et le comptage des impressions côté serveur.
- Ajouter les tests ciblés et mettre à jour le Service Worker.

## Exclusions
- Aucune migration SQL, aucun nouvel emplacement en base ni interrupteur de placement supplémentaire.
- Aucun tarif, produit, budget, paiement, remboursement, moteur de diffusion ou règle métier nouvelle.
- Aucun déploiement, aucune opération Render/Neon/production, aucune activation commerciale et aucune fusion vers `main`.
- Aucun changement des décisions en attente, dont la question 41.

## Validation
- CI GitHub #49170505679 : tests 1 187/1 187 réussis, Docker réussi et contrôle Service Worker réussi sur le HEAD 24595e47f01d87bee09a3dd0fcbeeee05cdb56b7.
- Essais navigateur réels desktop/mobile : non exécutés ; l'URL Render fournie n'est pas accessible via l'outil navigateur et aucun navigateur authentifié/compte de test n'est disponible. Ils restent requis après déploiement de la branche de test.
- Responsive CSS et tests statiques ne constituent pas à eux seuls une recette visuelle.
