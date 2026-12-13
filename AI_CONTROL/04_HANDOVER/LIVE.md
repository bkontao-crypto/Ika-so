# Relais IKA SÔ — 13/12/2026 — TASK-050

- Dépôt : bkontao-crypto/Ika-so.
- Branche de référence : `Nouvelle/Conception_de_sponsoring`.
- Branche de travail active : `task/task-050-publicite-workflow-api-2026-12-13`.
- PR #265 : sous-lot SQL fusionné dans la branche de test ; commit de fusion `00a98a1906c0c437d51196ab15e0d29150c07b92`.
- PR #267 : ouverte en brouillon, source `task/task-050-publicite-workflow-api-2026-12-13`, cible `Nouvelle/Conception_de_sponsoring`, mergeable selon GitHub, non fusionnée.
- PR #266 : promotion de `Nouvelle/Conception_de_sponsoring` vers `main`, ouverte et non fusionnée ; ne pas modifier ni fusionner sans autorisation explicite.
- `main` reste au SHA `f84de2a3586cf42bf82be3774d30e7be8fa7d4bc`.
- TASK-025 : arrêtée par instruction du propriétaire ; ne pas reprendre.

## Étape terminée
Le socle SQL 135, son rollback protégé et le test PostgreSQL isolé ont été intégrés sur la branche de test via PR #265.

## Étape en cours — service/API
- Service de soumission, historique, révision, recours et modération ajouté.
- Routes annonceur et personnel protégées ajoutées.
- Garde serveur : approbation obligatoire avant commande/paiement ; paiement confirmé obligatoire avant activation.
- Les modifications d'une campagne gérée passent par une nouvelle révision et repassent en modération.
- Escalade périodique des recours après 48 heures.
- Tests unitaires, tests PostgreSQL isolés et matrice des routes personnel mis à jour.

## CI
- Dernière exécution entièrement verte : run #49129309941, SHA `583fe80b7fd42f67ea25595a91b912ff1f2876e7`, 1177 réussis / 0 échec ; jobs test, Docker et Service Worker réussis.
- Des changements supplémentaires ont été poussés depuis cette exécution ; run sur la tête actuelle à contrôler avant PR.

## Limites connues
Pas d'interface annonceur/Super Admin dans ce sous-lot. Pas de budget/tarifs ni activation de produits. Vidéo/carrousel, téléphone/WhatsApp et ciblage d'audience restent bloqués avant commande tant que leur diffusion n'est pas intégrée. Pas de nouvelle migration SQL.

## Garde-fous
Aucune opération Neon/Render/production, aucun déploiement, aucun paiement réel, aucune activation commerciale, aucune fusion par l'agent et aucun changement sur `main`.

## Prochaine action
Contrôler la CI de la PR #267 sur sa tête actuelle, corriger si nécessaire et présenter le résultat au propriétaire. Ne fusionner ni #267 ni #266 sans l'autorisation requise.
