# Carte de relais

- Statut : TASK-016 prioritaire et en cours sur la branche dédiée `feature/task-016-abonnements-sponsoring`.
- TASK-015 : recette visuelle mise en pause à la demande du propriétaire ; code fusionné, CI historique réussie, validation navigateur encore à faire.
- Autorisation : niveau C reçu le 2026-12-01 pour créer migration 113 + rollback uniquement dans la branche TASK-016. Aucune exécution en base réelle, aucune activation, aucune fusion, aucun déploiement.
- Fait : audit ciblé du moteur de commandes, du catalogue commercial, des activateurs Premium/BOOST, des campagnes et des notifications ; règles pures et tests ; migration 113 additive, rollback protégé et test PostgreSQL d'intégration ajoutés.
- Produits initiaux : 3 formules agence (5 000 / 15 000 / 30 000 FCFA par mois) et 4 durées sponsoring (3 / 7 / 15 / 30 jours) ; tous les produits sont inactifs par défaut.
- Schéma : formules configurables, abonnement courant, périodes achetées, événements d'audit, durée en mois figée dans les lignes de commande, emplacement/ciblage/compteur réel d'impressions des campagnes.
- CI : le commit de correction des règles pures 14b5e67 est réussi ; la CI du commit intégrant migration 113 et son test PostgreSQL doit encore être lue.
- Aucun changement Neon/Render, aucune migration exécutée sur une base réelle, aucune activation commerciale, aucune fusion et aucun déploiement.
- Prochaine action : lire le résultat CI du dernier SHA ; corriger tout échec puis poursuivre les services et routes côté serveur.
