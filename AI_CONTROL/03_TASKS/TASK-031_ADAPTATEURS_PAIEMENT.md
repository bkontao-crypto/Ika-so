# TASK-031 — Tests des adaptateurs de paiement CinetPay et PayDunya

Date : 06 décembre 2026.

## Objectif
Réduire le risque P0-14 identifié dans l'audit : disposer de tests automatisés dédiés aux adaptateurs checkout CinetPay et PayDunya, sans contacter les fournisseurs réels.

## Périmètre autorisé
- Tests Node.js avec une fonction `fetchImpl` simulée.
- Vérification des payloads checkout, URLs, en-têtes, statuts, montants et contrôles d'authenticité des notifications.
- Documentation, branche dédiée, PR brouillon et CI.
- Aucun changement de logique de production sauf découverte d'un défaut clairement démontré ; tout changement de ce type devra rester ciblé et documenté.

## Fichiers
- Ajout : `test/payment-provider-adapters.test.js`.
- Suivi : `AI_CONTROL/03_TASKS/CURRENT_TASK.md`, `AI_CONTROL/04_HANDOVER/LIVE.md`.
- Rapport : `AI_CONTROL/08_REPORTS/2026-12-06_TASK-031_ADAPTATEURS_PAIEMENT.md`.

## Cas couverts par le test ajouté
- CinetPay : création checkout, champs envoyés, identifiant normalisé, montant non multiple de 5 refusé sans appel réseau, réponse de création incomplète, vérification serveur après notification, statuts ACCEPTED/REFUSED/WAITING, notification invalide, confirmation sans statut.
- PayDunya : création sandbox, en-têtes et contenu, réponse incomplète, hash SHA-512 IPN, jeton absent, confirmation serveur, token URL-encodé, statuts completed/pending/cancelled et confirmation invalide.

## Validation
- Branche : `test/task-031-payment-adapters-fake-network-v2-2026-12-06`.
- Base : `main` au commit `04ed45b4e64864578c766833f53cb1ebf15f0a95`.
- Commit initial du test : `9af135e6795a0fa140b1db67826ace131b9ec0b6`.
- CI PR #196 en cours sur le HEAD documentaire ; résultat à vérifier après le dernier commit. Pas d'exécution locale revendiquée.

## Limites et exclusions
- Les tests simulent le réseau ; ils ne prouvent pas la compatibilité réelle avec les environnements CinetPay/PayDunya.
- Aucun identifiant ou secret réel ; clés factices uniquement.
- Aucun paiement, remboursement ou versement réel.
- Aucun changement de configuration, migration, base de données, déploiement, Render, Neon ou production.
- Les tests ne remplacent pas une recette fournisseur réelle distincte, qui exige une autorisation spécifique du propriétaire.
