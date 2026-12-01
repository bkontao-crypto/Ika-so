# Carte de relais

- Statut : TASK-015 étape 2 FUSIONNÉE (PR n°96, 01/12/2026 16h39 UTC, commit `e22662d`) ; CI `main` réussie (run 46693810043).
- En cours : correctif de test sur `fix/task-015-test-nettoyage` (nettoyage de `test/transactions-pg.test.js`, échec intermittent corrigé ; 819/819 en bac à sable). PR à fusionner par le propriétaire.
- Suivante : étape 3 — interfaces agence/propriétaire et Owner Center, puis étape 4 — recette (clair/sombre/mobile, permissions). Autorisation de l'étape 3 à confirmer.
- Commission : PENDING, taux/montant NULL ; aucun lien vers le journal ou les portefeuilles (verrou juridique).
- Interdictions : ne pas exécuter la migration 112 sur une base réelle, ne pas toucher Neon/Render/production, ne pas fusionner, ne pas déployer, ne pas activer les retraits, ne créer aucune commission.
