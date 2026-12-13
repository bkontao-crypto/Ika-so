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
- CI GitHub : à vérifier sur le HEAD de la PR.
- Essais navigateur réels desktop/mobile : à réaliser sur une préproduction accessible et authentifiée ; ils ne seront pas déclarés exécutés sans accès effectif à l'environnement et aux comptes de test.
- Responsive CSS et tests statiques ne constituent pas à eux seuls une recette visuelle.
