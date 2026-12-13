# Relais IKA SÔ — 13/12/2026 — TASK-050

- Dépôt : bkontao-crypto/Ika-so.
- Branche de référence : `Nouvelle/Conception_de_sponsoring`.
- Branche de travail : `task/task-050-publicite-soumission-moderation-2026-12-13`.
- PR #264 : fusionnée dans `Nouvelle/Conception_de_sponsoring` (documentation de TASK-050 uniquement).
- PR #263 : fermée sans fusion car elle ciblait `main` ; aucune modification n'a été intégrée à `main` par cette PR.
- TASK-025 : arrêtée par instruction explicite du propriétaire ; ne pas reprendre.
- Autorisation TASK-050 : niveau C accordé le 13/12/2026 pour migration additive et tests PostgreSQL isolés, exclusivement sur la branche de test.

## Lot migration 135 en cours

Objectif : créer le support persistant du cycle de modération des campagnes SPONSORED sans toucher aux campagnes, commandes, tarifs ou paiements existants.
- Dossiers versionnés par campagne.
- États de soumission, revue, décision, correction et recours.
- Délai de recours de 48 heures, calculé côté base.
- Recours confié à un modérateur différent du premier.
- Journal d'événements append-only.
- Un seul dossier actif par campagne.
- Retour arrière protégé : refuse toute suppression si des dossiers ou événements existent.

La migration précédente vérifiée est 134 ; 135 est donc le prochain numéro disponible. Les PR #263 et #264 ne contenaient que les trois fichiers de suivi, aucune migration.

## Limites d'exécution

Le clonage GitHub depuis l'environnement d'exécution local a échoué car l'hôte GitHub n'est pas résolu. Le code et les tests sont donc préparés via l'API GitHub ; la validation d'exécution sera demandée au workflow CI du dépôt, qui démarre PostgreSQL sur un runner et utilise `DATABASE_URL_TEST=.../ika_test`. Aucun test n'est déclaré réussi avant lecture du résultat CI.

Aucune opération Neon/Render/production, aucune migration exécutée en production, aucun paiement, aucune activation commerciale, aucun déploiement ni fusion. La PR sera dirigée exclusivement vers `Nouvelle/Conception_de_sponsoring`.
